<?php

namespace App\Http\Controllers;

use App\Models\Answer;
use App\Models\BlogPost;
use App\Models\Comment;
use App\Models\Like;
use App\Models\Question;
use App\Models\QuestionAttachment;
use App\Models\Subject;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use App\Services\SafeUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CommunityController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'subject', 'status']);

        $query = Question::query()
            ->where('status', '!=', 'hidden')
            ->with(['user.profile', 'subject'])
            ->orderByDesc('is_pinned')
            ->orderByDesc('created_at');

        if (! empty($filters['search'])) {
            $term = trim((string) $filters['search']);
            $query->where(function ($q) use ($term) {
                $q->where('title', 'like', "%{$term}%")
                    ->orWhere('body', 'like', "%{$term}%");
            });
        }

        if (! empty($filters['subject'])) {
            $query->whereHas('subject', fn ($sq) => $sq->where('slug', $filters['subject']));
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $questions = $query->paginate(10)->withQueryString()->through(fn (Question $q) => [
            'id' => $q->id,
            'title' => $q->title,
            'slug' => $q->slug,
            'excerpt' => Str::limit(strip_tags($q->body), 160),
            'grade_level' => $q->grade_level,
            'difficulty' => $q->difficulty ?? 'srednie',
            'is_urgent' => (bool) $q->is_urgent,
            'status' => $q->status,
            'is_pinned' => $q->is_pinned,
            'answers_count' => $q->answers_count,
            'views_count' => $q->views_count,
            'subject_name' => $q->subject->name,
            'subject_slug' => $q->subject->slug,
            'subject_color' => $q->subject->color,
            'author_name' => $q->user->name,
            'author_avatar' => $q->user->avatar_url,
            'created_at' => $q->created_at->diffForHumans(),
        ]);

        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug', 'color']);

        $leaderboard = User::query()
            ->where('is_active', true)
            ->where('is_banned', false)
            ->with('profile')
            ->orderByDesc('points')
            ->limit(8)
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'avatar_url' => $u->avatar_url,
                'points' => $u->points,
                'can_teach' => $u->can_teach,
            ]);

        return Inertia::render('Community/Index', [
            'questions' => $questions,
            'subjects' => $subjects,
            'leaderboard' => $leaderboard,
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']);

        return Inertia::render('Community/Create', [
            'subjects' => $subjects,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'subject_id' => ['required', 'integer', 'exists:subjects,id'],
            'title' => ['required', 'string', 'min:8', 'max:200'],
            'body' => ['required', 'string', 'min:15', 'max:8000'],
            'grade_level' => ['nullable', 'string', 'max:64'],
            'difficulty' => ['nullable', 'in:latwe,srednie,trudne'],
            'is_urgent' => ['boolean'],
            'attachments' => ['nullable', 'array', 'max:3'],
            'attachments.*' => SafeUploadService::imageRules(true, 4096),
        ], [
            'attachments.*.max' => 'Każde zdjęcie może mieć maksymalnie 4 MB.',
        ]);

        $user = $request->user();

        $question = DB::transaction(function () use ($validated, $request, $user) {
            $slugBase = Str::slug($validated['title']);
            $slug = ($slugBase ?: 'pytanie').'-'.Str::lower(Str::random(6));

            $question = Question::create([
                'user_id' => $user->id,
                'subject_id' => $validated['subject_id'],
                'title' => $validated['title'],
                'slug' => $slug,
                'body' => $validated['body'],
                'grade_level' => $validated['grade_level'] ?? null,
                'difficulty' => $validated['difficulty'] ?? 'srednie',
                'is_urgent' => (bool) ($validated['is_urgent'] ?? false),
                'status' => 'open',
            ]);

            if ($request->hasFile('attachments')) {
                foreach ($request->file('attachments') as $file) {
                    $path = SafeUploadService::store($file, 'question_attachments', 'public');
                    QuestionAttachment::create([
                        'question_id' => $question->id,
                        'file_path' => $path,
                        'file_name' => $file->getClientOriginalName(),
                        'mime_type' => SafeUploadService::detectMimeType($file),
                        'file_size' => $file->getSize(),
                    ]);
                }
            }

            $user->increment('points', 10);

            return $question;
        });

        ActivityLogger::logUser($user, 'community.question_created', "Dodano pytanie: {$question->title}", [
            'question_id' => $question->id,
        ], $request);

        return redirect()->route('community.show', $question->slug)->with('success', 'Pytanie zostało opublikowane! Zdobywasz +10 pkt.');
    }

    public function show(Request $request, string $slug): Response
    {
        $question = Question::where('slug', $slug)
            ->with([
                'user.profile',
                'subject',
                'attachments',
                'comments' => fn ($q) => $q->where('is_hidden', false)->with('user.profile')->orderBy('created_at'),
                'answers' => fn ($q) => $q->where('is_hidden', false)
                    ->with(['user.profile', 'comments' => fn ($cq) => $cq->where('is_hidden', false)->with('user.profile')->orderBy('created_at')])
                    ->orderByDesc('is_accepted')
                    ->orderByDesc('likes_count')
                    ->orderBy('created_at'),
            ])
            ->firstOrFail();

        if ($question->status === 'hidden' && ! $request->user()?->hasPermission('community.moderate')) {
            abort(404);
        }

        $question->increment('views_count');

        $userId = $request->user()?->id;
        $likedAnswerIds = $userId
            ? Like::where('user_id', $userId)
                ->where('likeable_type', Answer::class)
                ->whereIn('likeable_id', $question->answers->pluck('id'))
                ->pluck('likeable_id')
                ->all()
            : [];

        $suggestedTutors = User::query()
            ->where('is_active', true)
            ->where('is_banned', false)
            ->where('can_teach', true)
            ->whereHas('tutorProfile', function ($q) use ($question) {
                $q->where('is_visible', true)
                    ->whereHas('tutorSubjects', fn ($ts) => $ts->where('subject_id', $question->subject_id));
            })
            ->with(['profile', 'tutorProfile'])
            ->limit(3)
            ->get()
            ->map(fn (User $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'avatar_url' => $t->avatar_url,
                'headline' => $t->tutorProfile?->headline ?? '',
                'hourly_rate' => (float) ($t->tutorProfile?->hourly_rate ?? 50),
                'rating_avg' => (float) ($t->tutorProfile?->rating_avg ?? 0),
                'is_verified' => (bool) ($t->tutorProfile?->is_verified ?? false),
            ]);

        $relatedBlogs = BlogPost::query()
            ->where('status', 'published')
            ->where('subject_id', $question->subject_id)
            ->with('user')
            ->orderByDesc('likes_count')
            ->limit(2)
            ->get()
            ->map(fn (BlogPost $b) => [
                'id' => $b->id,
                'title' => $b->title,
                'slug' => $b->slug,
                'reading_time_minutes' => $b->reading_time_minutes,
                'author_name' => $b->user->name,
            ]);

        return Inertia::render('Community/Show', [
            'question' => [
                'id' => $question->id,
                'title' => $question->title,
                'slug' => $question->slug,
                'body' => $question->body,
                'grade_level' => $question->grade_level,
                'difficulty' => $question->difficulty ?? 'srednie',
                'is_urgent' => (bool) $question->is_urgent,
                'status' => $question->status,
                'best_answer_id' => $question->best_answer_id,
                'views_count' => $question->views_count,
                'answers_count' => $question->answers_count,
                'subject_id' => $question->subject_id,
                'subject_name' => $question->subject->name,
                'subject_slug' => $question->subject->slug,
                'author_id' => $question->user_id,
                'author_name' => $question->user->name,
                'author_avatar' => $question->user->avatar_url,
                'author_points' => $question->user->points,
                'created_at' => $question->created_at->format('d.m.Y H:i'),
                'can_mark_best' => $userId !== null && ($userId === $question->user_id || $request->user()?->hasPermission('community.moderate')),
                'attachments' => $question->attachments->map(fn ($a) => [
                    'id' => $a->id,
                    'url' => $a->url,
                    'file_name' => $a->file_name,
                ]),
                'comments' => $question->comments->map(fn ($c) => [
                    'id' => $c->id,
                    'body' => $c->body,
                    'author_name' => $c->user->name,
                    'created_at' => $c->created_at->diffForHumans(),
                ]),
            ],
            'answers' => $question->answers->map(fn (Answer $a) => [
                'id' => $a->id,
                'body' => $a->body,
                'answer_type' => $a->answer_type ?? 'solution',
                'is_accepted' => $a->is_accepted,
                'likes_count' => $a->likes_count,
                'is_liked' => in_array($a->id, $likedAnswerIds, true),
                'author_id' => $a->user_id,
                'author_name' => $a->user->name,
                'author_avatar' => $a->user->avatar_url,
                'author_points' => $a->user->points,
                'author_is_tutor' => $a->user->can_teach,
                'created_at' => $a->created_at->format('d.m.Y H:i'),
                'comments' => $a->comments->map(fn ($c) => [
                    'id' => $c->id,
                    'body' => $c->body,
                    'author_name' => $c->user->name,
                    'created_at' => $c->created_at->diffForHumans(),
                ]),
            ]),
            'suggestedTutors' => $suggestedTutors,
            'relatedBlogs' => $relatedBlogs,
        ]);
    }

    public function storeAnswer(Request $request, Question $question): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'min:10', 'max:6000'],
            'answer_type' => ['nullable', 'in:solution,hint'],
        ]);

        $user = $request->user();

        DB::transaction(function () use ($question, $validated, $user) {
            Answer::create([
                'question_id' => $question->id,
                'user_id' => $user->id,
                'body' => $validated['body'],
                'answer_type' => $validated['answer_type'] ?? 'solution',
            ]);

            $question->increment('answers_count');
            $user->increment('points', 15);
        });

        if ($question->user_id !== $user->id) {
            NotificationService::send(
                $question->user_id,
                'question_answered',
                'Nowa odpowiedź na Twoje pytanie!',
                "{$user->name} odpowiedział(a) w wątku „{$question->title}”.",
                route('community.show', $question->slug)
            );
        }

        return back()->with('success', 'Odpowiedź została dodana! Zdobywasz +15 pkt.');
    }

    public function storeComment(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'commentable_type' => ['required', 'in:question,answer'],
            'commentable_id' => ['required', 'integer'],
            'body' => ['required', 'string', 'min:2', 'max:1000'],
        ]);

        $modelClass = $validated['commentable_type'] === 'question' ? Question::class : Answer::class;
        $target = $modelClass::findOrFail($validated['commentable_id']);

        Comment::create([
            'commentable_type' => $modelClass,
            'commentable_id' => $target->id,
            'user_id' => $request->user()->id,
            'body' => $validated['body'],
        ]);

        return back()->with('success', 'Komentarz został dodany.');
    }

    public function toggleLike(Request $request, Answer $answer): RedirectResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user, $answer) {
            $existing = Like::where('user_id', $user->id)
                ->where('likeable_type', Answer::class)
                ->where('likeable_id', $answer->id)
                ->first();

            if ($existing) {
                $existing->delete();
                $answer->decrement('likes_count');
            } else {
                Like::create([
                    'user_id' => $user->id,
                    'likeable_type' => Answer::class,
                    'likeable_id' => $answer->id,
                ]);
                $answer->increment('likes_count');
                if ($answer->user_id !== $user->id) {
                    $answer->user()->increment('points', 5);
                }
            }
        });

        return back();
    }

    public function markBestAnswer(Request $request, Question $question, Answer $answer): RedirectResponse
    {
        Gate::authorize('markBestAnswer', $question);
        abort_unless($answer->question_id === $question->id, 404);

        DB::transaction(function () use ($question, $answer) {
            Answer::where('question_id', $question->id)->update(['is_accepted' => false]);
            $answer->update(['is_accepted' => true]);

            $alreadySolved = $question->best_answer_id !== null;
            $question->update([
                'best_answer_id' => $answer->id,
                'status' => 'solved',
            ]);

            if (! $alreadySolved && $answer->user_id !== $question->user_id) {
                $answer->user()->increment('points', 25);
            }
        });

        if ($answer->user_id !== $request->user()->id) {
            NotificationService::send(
                $answer->user_id,
                'best_answer',
                'Twoja odpowiedź została oznaczona jako najlepsza!',
                "Zdobyłeś +25 pkt za rozwiązanie w wątku „{$question->title}”.",
                route('community.show', $question->slug)
            );
        }

        return back()->with('success', 'Oznaczono najlepszą odpowiedź!');
    }
}
