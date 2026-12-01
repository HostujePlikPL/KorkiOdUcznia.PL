<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Favorite;
use App\Models\PlatformNotification;
use App\Models\Question;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\BadgeService;
use App\Services\TutorCardFormatter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentDashboardController extends Controller
{
    public function dashboard(Request $request): Response
    {
        $user = $request->user();
        BadgeService::syncAutomaticBadges($user);
        $favoriteIds = $user->favorites()->pluck('tutor_id')->all();

        $nextLesson = Booking::query()
            ->where('student_id', $user->id)
            ->whereIn('status', [Booking::STATUS_CONFIRMED, Booking::STATUS_PENDING])
            ->where('scheduled_start_at', '>=', now())
            ->with(['tutor.profile', 'subject'])
            ->orderBy('scheduled_start_at')
            ->first();

        $recentActivity = $user->activityLogs()
            ->orderByDesc('created_at')
            ->limit(6)
            ->get()
            ->map(fn ($log) => [
                'id' => $log->id,
                'description' => $log->description,
                'created_at' => $log->created_at?->diffForHumans(),
            ]);

        $recommendedTutors = User::query()
            ->where('id', '!=', $user->id)
            ->where('can_teach', true)
            ->where('is_active', true)
            ->where('is_banned', false)
            ->whereHas('tutorProfile', fn ($q) => $q->where('is_visible', true)->where('is_accepting_students', true))
            ->with(['profile', 'badges', 'tutorProfile.tutorSubjects.subject', 'availabilities' => fn ($q) => $q->where('is_active', true)])
            ->limit(3)
            ->get()
            ->map(fn (User $t) => TutorCardFormatter::format($t, $favoriteIds));

        $recentConversations = Conversation::query()
            ->where(fn ($q) => $q->where('participant_one_id', $user->id)->orWhere('participant_two_id', $user->id))
            ->with(['participantOne.profile', 'participantTwo.profile', 'latestMessage'])
            ->orderByDesc('last_message_at')
            ->limit(4)
            ->get()
            ->map(function (Conversation $conv) use ($user) {
                $other = $conv->otherParticipantFor($user->id);

                return [
                    'id' => $conv->id,
                    'other_name' => $other?->name ?? 'Użytkownik',
                    'other_avatar' => $other?->avatar_url,
                    'last_body' => $conv->latestMessage?->body ?? ($conv->latestMessage?->attachment_name ? 'Załącznik: '.$conv->latestMessage->attachment_name : 'Brak wiadomości'),
                    'last_at' => $conv->last_message_at?->diffForHumans(),
                ];
            });

        $notifications = PlatformNotification::query()
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn ($n) => [
                'id' => $n->id,
                'title' => $n->title,
                'body' => $n->body,
                'action_url' => $n->action_url,
                'is_read' => $n->read_at !== null,
                'created_at' => $n->created_at->diffForHumans(),
            ]);

        $stats = [
            'upcoming_lessons' => Booking::where('student_id', $user->id)
                ->whereIn('status', [Booking::STATUS_CONFIRMED, Booking::STATUS_PENDING])
                ->where('scheduled_start_at', '>=', now())
                ->count(),
            'completed_lessons' => Booking::where('student_id', $user->id)
                ->where('status', Booking::STATUS_COMPLETED)
                ->count(),
            'questions_asked' => Question::where('user_id', $user->id)->count(),
            'points' => $user->points,
        ];

        return Inertia::render('Student/Dashboard', [
            'nextLesson' => $nextLesson ? $this->formatBooking($nextLesson) : null,
            'recentActivity' => $recentActivity,
            'recommendedTutors' => $recommendedTutors,
            'recentConversations' => $recentConversations,
            'notifications' => $notifications,
            'stats' => $stats,
        ]);
    }

    public function lessons(Request $request): Response
    {
        $user = $request->user();
        $status = $request->query('status');

        $query = Booking::query()
            ->where('student_id', $user->id)
            ->with(['tutor.profile', 'subject', 'review', 'statusHistory.changer'])
            ->orderByDesc('scheduled_start_at');

        if ($status) {
            $query->where('status', $status);
        }

        $bookings = $query->paginate(10)->withQueryString()->through(fn (Booking $b) => $this->formatBooking($b));

        return Inertia::render('Student/Lessons', [
            'bookings' => $bookings,
            'statusFilter' => $status ?? '',
        ]);
    }

    public function questions(Request $request): Response
    {
        $questions = Question::query()
            ->where('user_id', $request->user()->id)
            ->with('subject')
            ->orderByDesc('created_at')
            ->paginate(10)
            ->through(fn (Question $q) => [
                'id' => $q->id,
                'title' => $q->title,
                'slug' => $q->slug,
                'status' => $q->status,
                'subject_name' => $q->subject->name,
                'answers_count' => $q->answers_count,
                'views_count' => $q->views_count,
                'created_at' => $q->created_at->format('d.m.Y H:i'),
            ]);

        return Inertia::render('Student/Questions', [
            'questions' => $questions,
        ]);
    }

    public function favorites(Request $request): Response
    {
        $user = $request->user();
        $favoriteTutorIds = $user->favorites()->pluck('tutor_id')->all();

        $tutors = User::query()
            ->whereIn('id', $favoriteTutorIds ?: [0])
            ->where('is_active', true)
            ->where('is_banned', false)
            ->with(['profile', 'badges', 'tutorProfile.tutorSubjects.subject', 'availabilities' => fn ($q) => $q->where('is_active', true)])
            ->get()
            ->map(fn (User $t) => TutorCardFormatter::format($t, $favoriteTutorIds));

        return Inertia::render('Student/Favorites', [
            'tutors' => $tutors,
        ]);
    }

    public function toggleFavorite(Request $request, User $tutor): RedirectResponse
    {
        $user = $request->user();

        $existing = Favorite::where('user_id', $user->id)->where('tutor_id', $tutor->id)->first();
        if ($existing) {
            $existing->delete();

            return back()->with('info', 'Usunięto korepetytora z ulubionych.');
        }

        Favorite::create([
            'user_id' => $user->id,
            'tutor_id' => $tutor->id,
        ]);

        ActivityLogger::logUser($user, 'favorite.added', "Dodano korepetytora {$tutor->name} do ulubionych.", ['tutor_id' => $tutor->id], $request);

        return back()->with('success', 'Dodano korepetytora do ulubionych!');
    }

    public function history(Request $request): Response
    {
        $user = $request->user();

        $pastBookings = Booking::query()
            ->where('student_id', $user->id)
            ->whereIn('status', [Booking::STATUS_COMPLETED, Booking::STATUS_CANCELLED, Booking::STATUS_NO_SHOW])
            ->with(['tutor.profile', 'subject', 'review', 'statusHistory'])
            ->orderByDesc('scheduled_start_at')
            ->paginate(10)
            ->through(fn (Booking $b) => $this->formatBooking($b));

        $activityLogs = $user->activityLogs()
            ->orderByDesc('created_at')
            ->limit(20)
            ->get()
            ->map(fn ($l) => [
                'id' => $l->id,
                'description' => $l->description,
                'created_at' => $l->created_at?->format('d.m.Y H:i'),
            ]);

        return Inertia::render('Student/History', [
            'pastBookings' => $pastBookings,
            'activityLogs' => $activityLogs,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatBooking(Booking $b): array
    {
        return [
            'id' => $b->id,
            'booking_code' => $b->booking_code,
            'tutor_id' => $b->tutor_id,
            'tutor_name' => $b->tutor->name,
            'tutor_avatar' => $b->tutor->avatar_url,
            'subject_name' => $b->subject->name,
            'scheduled_start_at' => $b->scheduled_start_at->format('d.m.Y H:i'),
            'scheduled_start_iso' => $b->scheduled_start_at->format('Y-m-d\TH:i'),
            'duration_minutes' => $b->duration_minutes,
            'total_price' => (float) $b->total_price_snapshot,
            'payment_status' => $b->payment_status,
            'tip_amount' => (float) $b->tip_amount,
            'status' => $b->status,
            'topic' => $b->topic,
            'student_notes' => $b->student_notes,
            'cancellation_reason' => $b->cancellation_reason,
            'classroom_token' => $b->classroom_token,
            'has_review' => $b->relationLoaded('review') ? $b->review !== null : false,
            'can_enter_classroom' => in_array($b->status, [Booking::STATUS_CONFIRMED, Booking::STATUS_COMPLETED], true),
            'history' => $b->relationLoaded('statusHistory')
                ? $b->statusHistory->map(fn ($h) => [
                    'to_status' => $h->to_status,
                    'note' => $h->note,
                    'created_at' => $h->created_at?->format('d.m.Y H:i'),
                ])->values()->all()
                : [],
        ];
    }
}
