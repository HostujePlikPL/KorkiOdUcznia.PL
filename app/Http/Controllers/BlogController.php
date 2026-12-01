<?php

namespace App\Http\Controllers;

use App\Models\BlogPost;
use App\Models\Comment;
use App\Models\Like;
use App\Models\Subject;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\SafeUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class BlogController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'subject', 'level']);

        $query = BlogPost::query()
            ->where('status', 'published')
            ->with(['user.profile', 'subject'])
            ->orderByDesc('is_featured')
            ->orderByDesc('created_at');

        if (! empty($filters['search'])) {
            $term = trim((string) $filters['search']);
            $query->where(function ($q) use ($term) {
                $q->where('title', 'like', "%{$term}%")
                    ->orWhere('excerpt', 'like', "%{$term}%")
                    ->orWhere('content', 'like', "%{$term}%");
            });
        }

        if (! empty($filters['subject'])) {
            $query->whereHas('subject', fn ($sq) => $sq->where('slug', $filters['subject']));
        }

        if (! empty($filters['level'])) {
            $query->where('difficulty_level', $filters['level']);
        }

        $posts = $query->paginate(9)->withQueryString()->through(fn (BlogPost $p) => [
            'id' => $p->id,
            'title' => $p->title,
            'slug' => $p->slug,
            'excerpt' => $p->excerpt,
            'cover_url' => $p->cover_url,
            'difficulty_level' => $p->difficulty_level,
            'reading_time_minutes' => $p->reading_time_minutes,
            'tags' => $p->tags ?? [],
            'views_count' => $p->views_count,
            'likes_count' => $p->likes_count,
            'comments_count' => $p->comments_count,
            'is_featured' => $p->is_featured,
            'subject_name' => $p->subject->name,
            'subject_slug' => $p->subject->slug,
            'subject_color' => $p->subject->color,
            'author_id' => $p->user_id,
            'author_name' => $p->user->name,
            'author_avatar' => $p->user->avatar_url,
            'author_is_tutor' => $p->user->can_teach,
            'created_at' => $p->created_at->format('d.m.Y'),
        ]);

        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug', 'color']);

        return Inertia::render('Blog/Index', [
            'posts' => $posts,
            'subjects' => $subjects,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']);

        return Inertia::render('Blog/Create', [
            'subjects' => $subjects,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'subject_id' => ['required', 'integer', 'exists:subjects,id'],
            'title' => ['required', 'string', 'min:8', 'max:200'],
            'excerpt' => ['nullable', 'string', 'max:400'],
            'content' => ['required', 'string', 'min:50', 'max:30000'],
            'difficulty_level' => ['required', 'in:podstawowy,sredni,rozszerzony'],
            'tags' => ['nullable', 'array', 'max:8'],
            'tags.*' => ['string', 'max:35'],
            'cover_image' => SafeUploadService::imageRules(false, 4096),
        ]);

        $user = $request->user();

        $post = DB::transaction(function () use ($validated, $request, $user) {
            $slugBase = Str::slug($validated['title']);
            $slug = ($slugBase ?: 'artykul').'-'.Str::lower(Str::random(6));
            $wordCount = str_word_count(strip_tags($validated['content']));
            $readingMinutes = max(2, (int) ceil($wordCount / 180));

            $coverPath = null;
            if ($request->hasFile('cover_image')) {
                $coverPath = SafeUploadService::store($request->file('cover_image'), 'blog_covers', 'public');
            }

            $post = BlogPost::create([
                'user_id' => $user->id,
                'subject_id' => $validated['subject_id'],
                'title' => $validated['title'],
                'slug' => $slug,
                'excerpt' => ! empty($validated['excerpt'])
                    ? $validated['excerpt']
                    : Str::limit(strip_tags($validated['content']), 220),
                'content' => $validated['content'],
                'cover_image_path' => $coverPath,
                'difficulty_level' => $validated['difficulty_level'],
                'reading_time_minutes' => $readingMinutes,
                'tags' => $validated['tags'] ?? [],
                'status' => 'published',
            ]);

            $user->increment('points', 30);

            return $post;
        });

        ActivityLogger::logUser($user, 'blog.post_created', "Opublikowano poradnik: {$post->title}", [
            'blog_post_id' => $post->id,
        ], $request);

        return redirect()->route('blog.show', $post->slug)->with('success', 'Poradnik został opublikowany! Zdobywasz +30 pkt społeczności.');
    }

    public function show(Request $request, string $slug): Response
    {
        $post = BlogPost::where('slug', $slug)
            ->with([
                'user.profile',
                'user.tutorProfile',
                'subject',
                'comments' => fn ($q) => $q->where('is_hidden', false)->with('user.profile')->orderBy('created_at'),
            ])
            ->firstOrFail();

        if ($post->status === 'hidden' && ! $request->user()?->hasPermission('community.moderate')) {
            abort(404);
        }

        $post->increment('views_count');

        $userId = $request->user()?->id;
        $isLiked = $userId
            ? Like::where('user_id', $userId)
                ->where('likeable_type', BlogPost::class)
                ->where('likeable_id', $post->id)
                ->exists()
            : false;

        $relatedTutors = User::query()
            ->where('is_active', true)
            ->where('is_banned', false)
            ->where('can_teach', true)
            ->whereHas('tutorProfile', function ($q) use ($post) {
                $q->where('is_visible', true)
                    ->whereHas('tutorSubjects', fn ($ts) => $ts->where('subject_id', $post->subject_id));
            })
            ->with(['profile', 'tutorProfile'])
            ->limit(3)
            ->get()
            ->map(fn (User $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'avatar_url' => $t->avatar_url,
                'hourly_rate' => (float) ($t->tutorProfile?->hourly_rate ?? 50),
                'rating_avg' => (float) ($t->tutorProfile?->rating_avg ?? 0),
                'is_verified' => (bool) ($t->tutorProfile?->is_verified ?? false),
            ]);

        return Inertia::render('Blog/Show', [
            'post' => [
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'excerpt' => $post->excerpt,
                'content' => $post->content,
                'cover_url' => $post->cover_url,
                'difficulty_level' => $post->difficulty_level,
                'reading_time_minutes' => $post->reading_time_minutes,
                'tags' => $post->tags ?? [],
                'views_count' => $post->views_count,
                'likes_count' => $post->likes_count,
                'comments_count' => $post->comments_count,
                'is_liked' => $isLiked,
                'subject_name' => $post->subject->name,
                'subject_slug' => $post->subject->slug,
                'subject_color' => $post->subject->color,
                'author_id' => $post->user_id,
                'author_name' => $post->user->name,
                'author_avatar' => $post->user->avatar_url,
                'author_points' => $post->user->points,
                'author_tagline' => $post->user->profile?->tagline,
                'author_is_tutor' => $post->user->can_teach && (bool) ($post->user->tutorProfile?->is_visible ?? false),
                'created_at' => $post->created_at->format('d.m.Y H:i'),
            ],
            'comments' => $post->comments->map(fn (Comment $c) => [
                'id' => $c->id,
                'body' => $c->body,
                'author_name' => $c->user->name,
                'author_avatar' => $c->user->avatar_url,
                'created_at' => $c->created_at->diffForHumans(),
            ]),
            'relatedTutors' => $relatedTutors,
        ]);
    }

    public function toggleLike(Request $request, BlogPost $blogPost): RedirectResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user, $blogPost) {
            $existing = Like::where('user_id', $user->id)
                ->where('likeable_type', BlogPost::class)
                ->where('likeable_id', $blogPost->id)
                ->first();

            if ($existing) {
                $existing->delete();
                $blogPost->decrement('likes_count');
            } else {
                Like::create([
                    'user_id' => $user->id,
                    'likeable_type' => BlogPost::class,
                    'likeable_id' => $blogPost->id,
                ]);
                $blogPost->increment('likes_count');
                if ($blogPost->user_id !== $user->id) {
                    $blogPost->user()->increment('points', 5);
                }
            }
        });

        return back();
    }

    public function storeComment(Request $request, BlogPost $blogPost): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:1500'],
        ]);

        DB::transaction(function () use ($request, $blogPost, $validated) {
            Comment::create([
                'commentable_type' => BlogPost::class,
                'commentable_id' => $blogPost->id,
                'user_id' => $request->user()->id,
                'body' => $validated['body'],
            ]);

            $blogPost->increment('comments_count');
        });

        return back()->with('success', 'Komentarz został dodany.');
    }
}
