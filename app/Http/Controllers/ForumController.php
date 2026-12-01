<?php

namespace App\Http\Controllers;

use App\Models\ForumPost;
use App\Models\ForumTopic;
use App\Models\Like;
use App\Models\Subject;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ForumController extends Controller
{
    public const CATEGORIES = [
        'dyskusja' => 'Ogólna dyskusja',
        'matura_egzaminy' => 'Matura i egzaminy',
        'notatki_materialy' => 'Notatki i materiały',
        'metody_nauki' => 'Metody nauki',
        'studia_kariera' => 'Studia i kierunki',
    ];

    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'category', 'subject']);

        $query = ForumTopic::query()
            ->where('status', 'open')
            ->with(['user.profile', 'subject'])
            ->orderByDesc('is_pinned')
            ->orderByDesc('last_activity_at')
            ->orderByDesc('created_at');

        if (! empty($filters['search'])) {
            $term = trim((string) $filters['search']);
            $query->where(function ($q) use ($term) {
                $q->where('title', 'like', "%{$term}%")
                    ->orWhere('body', 'like', "%{$term}%");
            });
        }

        if (! empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }

        if (! empty($filters['subject'])) {
            $query->whereHas('subject', fn ($sq) => $sq->where('slug', $filters['subject']));
        }

        $topics = $query->paginate(12)->withQueryString()->through(fn (ForumTopic $t) => [
            'id' => $t->id,
            'title' => $t->title,
            'slug' => $t->slug,
            'excerpt' => Str::limit(strip_tags($t->body), 160),
            'category' => $t->category,
            'category_label' => self::CATEGORIES[$t->category] ?? $t->category,
            'subject_name' => $t->subject?->name,
            'subject_slug' => $t->subject?->slug,
            'views_count' => $t->views_count,
            'replies_count' => $t->replies_count,
            'likes_count' => $t->likes_count,
            'is_pinned' => $t->is_pinned,
            'is_locked' => $t->is_locked,
            'author_name' => $t->user->name,
            'author_avatar' => $t->user->avatar_url,
            'last_activity' => ($t->last_activity_at ?? $t->created_at)->diffForHumans(),
        ]);

        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']);

        return Inertia::render('Forum/Index', [
            'topics' => $topics,
            'subjects' => $subjects,
            'categories' => self::CATEGORIES,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']);

        return Inertia::render('Forum/Create', [
            'subjects' => $subjects,
            'categories' => self::CATEGORIES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category' => ['required', 'in:dyskusja,matura_egzaminy,notatki_materialy,metody_nauki,studia_kariera'],
            'subject_id' => ['nullable', 'integer', 'exists:subjects,id'],
            'title' => ['required', 'string', 'min:6', 'max:200'],
            'body' => ['required', 'string', 'min:15', 'max:10000'],
        ]);

        $user = $request->user();

        $topic = DB::transaction(function () use ($validated, $user) {
            $slugBase = Str::slug($validated['title']);
            $slug = ($slugBase ?: 'temat').'-'.Str::lower(Str::random(6));

            $topic = ForumTopic::create([
                'user_id' => $user->id,
                'subject_id' => $validated['subject_id'] ?: null,
                'category' => $validated['category'],
                'title' => $validated['title'],
                'slug' => $slug,
                'body' => $validated['body'],
                'status' => 'open',
                'last_activity_at' => now(),
            ]);

            $user->increment('points', 10);

            return $topic;
        });

        ActivityLogger::logUser($user, 'forum.topic_created', "Założono temat na forum: {$topic->title}", [
            'forum_topic_id' => $topic->id,
        ], $request);

        return redirect()->route('forum.show', $topic->slug)->with('success', 'Wątek na forum został utworzony! Zdobywasz +10 pkt.');
    }

    public function show(Request $request, string $slug): Response
    {
        $topic = ForumTopic::where('slug', $slug)
            ->with([
                'user.profile',
                'subject',
                'posts' => fn ($q) => $q->where('is_hidden', false)->with('user.profile'),
            ])
            ->firstOrFail();

        if ($topic->status === 'hidden' && ! $request->user()?->hasPermission('community.moderate')) {
            abort(404);
        }

        $topic->increment('views_count');

        $userId = $request->user()?->id;
        $topicLiked = $userId
            ? Like::where('user_id', $userId)
                ->where('likeable_type', ForumTopic::class)
                ->where('likeable_id', $topic->id)
                ->exists()
            : false;

        $likedPostIds = $userId
            ? Like::where('user_id', $userId)
                ->where('likeable_type', ForumPost::class)
                ->whereIn('likeable_id', $topic->posts->pluck('id'))
                ->pluck('likeable_id')
                ->all()
            : [];

        return Inertia::render('Forum/Show', [
            'topic' => [
                'id' => $topic->id,
                'title' => $topic->title,
                'slug' => $topic->slug,
                'body' => $topic->body,
                'category' => $topic->category,
                'category_label' => self::CATEGORIES[$topic->category] ?? $topic->category,
                'subject_name' => $topic->subject?->name,
                'subject_slug' => $topic->subject?->slug,
                'views_count' => $topic->views_count,
                'replies_count' => $topic->replies_count,
                'likes_count' => $topic->likes_count,
                'is_liked' => $topicLiked,
                'is_pinned' => $topic->is_pinned,
                'is_locked' => $topic->is_locked,
                'author_id' => $topic->user_id,
                'author_name' => $topic->user->name,
                'author_avatar' => $topic->user->avatar_url,
                'author_points' => $topic->user->points,
                'author_is_tutor' => $topic->user->can_teach,
                'created_at' => $topic->created_at->format('d.m.Y H:i'),
            ],
            'posts' => $topic->posts->map(fn (ForumPost $p) => [
                'id' => $p->id,
                'body' => $p->body,
                'likes_count' => $p->likes_count,
                'is_liked' => in_array($p->id, $likedPostIds, true),
                'author_id' => $p->user_id,
                'author_name' => $p->user->name,
                'author_avatar' => $p->user->avatar_url,
                'author_points' => $p->user->points,
                'author_is_tutor' => $p->user->can_teach,
                'created_at' => $p->created_at->format('d.m.Y H:i'),
            ]),
        ]);
    }

    public function storePost(Request $request, ForumTopic $forumTopic): RedirectResponse
    {
        if ($forumTopic->is_locked) {
            return back()->with('error', 'Ten wątek został zamknięty przez moderatora.');
        }

        $validated = $request->validate([
            'body' => ['required', 'string', 'min:4', 'max:6000'],
        ]);

        $user = $request->user();

        DB::transaction(function () use ($forumTopic, $validated, $user) {
            ForumPost::create([
                'forum_topic_id' => $forumTopic->id,
                'user_id' => $user->id,
                'body' => $validated['body'],
            ]);

            $forumTopic->increment('replies_count');
            $forumTopic->update(['last_activity_at' => now()]);
            $user->increment('points', 10);
        });

        if ($forumTopic->user_id !== $user->id) {
            NotificationService::send(
                $forumTopic->user_id,
                'forum_reply',
                'Nowy wpis w Twoim wątku na forum',
                "{$user->name} odpowiedział(a) w temacie „{$forumTopic->title}”.",
                route('forum.show', $forumTopic->slug)
            );
        }

        return back()->with('success', 'Wpis został dodany! Zdobywasz +10 pkt.');
    }

    public function toggleTopicLike(Request $request, ForumTopic $forumTopic): RedirectResponse
    {
        $this->toggleMorphLike($request->user(), $forumTopic);

        return back();
    }

    public function togglePostLike(Request $request, ForumPost $forumPost): RedirectResponse
    {
        $this->toggleMorphLike($request->user(), $forumPost);

        return back();
    }

    private function toggleMorphLike($user, ForumTopic|ForumPost $model): void
    {
        DB::transaction(function () use ($user, $model) {
            $existing = Like::where('user_id', $user->id)
                ->where('likeable_type', $model::class)
                ->where('likeable_id', $model->id)
                ->first();

            if ($existing) {
                $existing->delete();
                $model->decrement('likes_count');
            } else {
                Like::create([
                    'user_id' => $user->id,
                    'likeable_type' => $model::class,
                    'likeable_id' => $model->id,
                ]);
                $model->increment('likes_count');
                if ($model->user_id !== $user->id) {
                    $model->user()->increment('points', 5);
                }
            }
        });
    }
}
