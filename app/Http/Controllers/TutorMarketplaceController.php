<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Subject;
use App\Models\User;
use App\Services\BadgeService;
use App\Services\TutorCardFormatter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TutorMarketplaceController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only([
            'search',
            'subject',
            'level',
            'max_price',
            'min_rating',
            'day',
            'duration',
            'sort',
        ]);

        $favoriteIds = $request->user()
            ? $request->user()->favorites()->pluck('tutor_id')->all()
            : [];

        $query = User::query()
            ->where('is_active', true)
            ->where('is_banned', false)
            ->where('can_teach', true)
            ->whereHas('tutorProfile', function ($q) use ($filters) {
                $q->where('is_visible', true);

                if (! empty($filters['max_price'])) {
                    $q->where('hourly_rate', '<=', (float) $filters['max_price']);
                }

                if (! empty($filters['min_rating'])) {
                    $q->where('rating_avg', '>=', (float) $filters['min_rating']);
                }

                if (! empty($filters['duration'])) {
                    $dur = (int) $filters['duration'];
                    $q->where('min_lesson_duration', '<=', $dur)
                        ->where('max_lesson_duration', '>=', $dur);
                }

                if (! empty($filters['subject'])) {
                    $q->whereHas('tutorSubjects.subject', fn ($sq) => $sq->where('slug', $filters['subject']));
                }

                if (! empty($filters['level'])) {
                    $q->whereHas('tutorSubjects', fn ($sq) => $sq->where('level', $filters['level']));
                }
            })
            ->with([
                'profile',
                'badges',
                'tutorProfile.tutorSubjects.subject',
                'availabilities' => fn ($q) => $q->where('is_active', true),
            ]);

        if (! empty($filters['search'])) {
            $term = trim((string) $filters['search']);
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                    ->orWhereHas('tutorProfile', function ($tp) use ($term) {
                        $tp->where('headline', 'like', "%{$term}%")
                            ->orWhere('bio', 'like', "%{$term}%");
                    })
                    ->orWhereHas('tutorProfile.tutorSubjects.subject', function ($sq) use ($term) {
                        $sq->where('name', 'like', "%{$term}%");
                    });
            });
        }

        if (! empty($filters['day'])) {
            $day = (int) $filters['day'];
            $query->whereHas('availabilities', fn ($aq) => $aq->where('is_active', true)->where('day_of_week', $day));
        }

        $sort = $filters['sort'] ?? 'recommended';
        if ($sort === 'price_asc') {
            $query->join('tutor_profiles as tp_sort', 'tp_sort.user_id', '=', 'users.id')
                ->orderBy('tp_sort.hourly_rate')
                ->select('users.*');
        } elseif ($sort === 'price_desc') {
            $query->join('tutor_profiles as tp_sort', 'tp_sort.user_id', '=', 'users.id')
                ->orderByDesc('tp_sort.hourly_rate')
                ->select('users.*');
        } else {
            $query->join('tutor_profiles as tp_sort', 'tp_sort.user_id', '=', 'users.id')
                ->orderByDesc('tp_sort.is_promoted')
                ->orderByDesc('tp_sort.is_verified')
                ->orderByDesc('tp_sort.rating_avg')
                ->orderByDesc('tp_sort.lessons_completed_count')
                ->select('users.*');
        }

        $tutors = $query->paginate(12)->withQueryString()->through(
            fn (User $tutor) => TutorCardFormatter::format($tutor, $favoriteIds)
        );

        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']);

        return Inertia::render('Marketplace/Index', [
            'tutors' => $tutors,
            'subjects' => $subjects,
            'filters' => $filters,
        ]);
    }

    public function show(Request $request, User $tutor): Response
    {
        abort_unless($tutor->can_teach && $tutor->is_active && ! $tutor->is_banned, 404);

        $tutor->load([
            'profile',
            'badges',
            'tutorProfile.tutorSubjects.subject',
            'availabilities' => fn ($q) => $q->where('is_active', true)->orderBy('day_of_week')->orderBy('start_time'),
            'reviewsReceived' => fn ($q) => $q->where('is_visible', true)->with(['student.profile', 'booking.subject'])->orderByDesc('created_at'),
        ]);

        if (! $tutor->tutorProfile || (! $tutor->tutorProfile->is_visible && $request->user()?->id !== $tutor->id && ! $request->user()?->isAdminPanelMember())) {
            abort(404);
        }

        $favoriteIds = $request->user()
            ? $request->user()->favorites()->pluck('tutor_id')->all()
            : [];

        // Wygeneruj dostępne sloty na najbliższe 14 dni z uwzględnieniem już istniejących rezerwacji
        $existingBookings = Booking::query()
            ->where('tutor_id', $tutor->id)
            ->whereIn('status', [Booking::STATUS_PENDING, Booking::STATUS_CONFIRMED])
            ->where('scheduled_start_at', '>=', now())
            ->where('scheduled_end_at', '<=', now()->addDays(15))
            ->get(['scheduled_start_at', 'scheduled_end_at']);

        $upcomingSlots = [];
        for ($i = 1; $i <= 14; $i++) {
            $date = now()->addDays($i);
            $dayOfWeek = $date->dayOfWeekIso;
            $dayAvailabilities = $tutor->availabilities->filter(function ($av) use ($dayOfWeek, $date) {
                if ($av->specific_date) {
                    return $av->specific_date->isSameDay($date);
                }

                return $av->is_recurring && $av->day_of_week === $dayOfWeek;
            });

            foreach ($dayAvailabilities as $av) {
                $cursor = Carbon::parse($date->format('Y-m-d').' '.$av->start_time);
                $end = Carbon::parse($date->format('Y-m-d').' '.$av->end_time);

                while ($cursor->copy()->addMinutes(60)->lte($end)) {
                    $slotStart = $cursor->copy();
                    $slotEnd = $cursor->copy()->addMinutes(60);

                    $isTaken = $existingBookings->contains(function ($b) use ($slotStart, $slotEnd) {
                        return $b->scheduled_start_at->lt($slotEnd) && $b->scheduled_end_at->gt($slotStart);
                    });

                    $upcomingSlots[] = [
                        'date' => $date->format('Y-m-d'),
                        'day_num' => $date->format('d'),
                        'day_short' => $date->locale('pl')->translatedFormat('D'),
                        'month_label' => $date->locale('pl')->translatedFormat('F Y'),
                        'date_label' => $date->locale('pl')->translatedFormat('D, d.m'),
                        'start_time' => $slotStart->format('H:i'),
                        'start_iso' => $slotStart->format('Y-m-d H:i:s'),
                        'is_taken' => $isTaken,
                    ];

                    $cursor->addMinutes(60);
                }
            }
        }

        BadgeService::syncAutomaticBadges($tutor);
        $card = TutorCardFormatter::format($tutor, $favoriteIds);

        $ratingCounts = [5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0];
        foreach ($tutor->reviewsReceived as $rev) {
            $r = max(1, min(5, (int) $rev->rating));
            $ratingCounts[$r]++;
        }

        return Inertia::render('Marketplace/Show', [
            'tutor' => [
                ...$card,
                'badges' => BadgeService::formatForUser($tutor),
                'points' => (int) $tutor->points,
                'member_since' => $tutor->created_at?->locale('pl')->translatedFormat('F Y'),
                'teaching_style' => $tutor->tutorProfile->teaching_style,
                'lesson_formats' => $tutor->tutorProfile->lesson_formats ?? ['Interaktywna tablica HD', 'Plan czasowy i agenda', 'Notatki po lekcji'],
                'achievements_highlight' => $tutor->tutorProfile->achievements_highlight,
                'response_time_minutes' => (int) ($tutor->tutorProfile->response_time_minutes ?? 15),
                'break_between_lessons_minutes' => (int) ($tutor->tutorProfile->break_between_lessons_minutes ?? 10),
                'min_lesson_duration' => $tutor->tutorProfile->min_lesson_duration,
                'max_lesson_duration' => $tutor->tutorProfile->max_lesson_duration,
                'allow_direct_messages' => (bool) ($tutor->profile?->allow_direct_messages ?? true),
                'rating_breakdown' => $ratingCounts,
                'tagline' => $tutor->profile?->tagline,
                'cover_url' => $tutor->profile?->cover_url,
                'accent_color' => $tutor->profile?->accent_color ?? '#2563EB',
                'instagram_url' => $tutor->profile?->instagram_url,
                'tiktok_url' => $tutor->profile?->tiktok_url,
                'youtube_url' => $tutor->profile?->youtube_url,
                'discord_handle' => $tutor->profile?->discord_handle,
                'website_url' => $tutor->profile?->website_url,
                'interests' => $tutor->profile?->interests ?? [],
                'availabilities' => $tutor->availabilities->map(fn ($av) => [
                    'id' => $av->id,
                    'day_of_week' => $av->day_of_week,
                    'specific_date' => $av->specific_date?->format('Y-m-d'),
                    'start_time' => substr((string) $av->start_time, 0, 5),
                    'end_time' => substr((string) $av->end_time, 0, 5),
                    'is_recurring' => $av->is_recurring,
                ]),
                'reviews' => $tutor->reviewsReceived->map(fn ($r) => [
                    'id' => $r->id,
                    'rating' => $r->rating,
                    'comment' => $r->comment,
                    'tutor_reply' => $r->tutor_reply,
                    'student_name' => $r->student->name,
                    'student_avatar' => $r->student->avatar_url,
                    'subject_name' => $r->booking?->subject?->name,
                    'created_at' => $r->created_at->format('d.m.Y'),
                ]),
            ],
            'upcomingSlots' => $upcomingSlots,
        ]);
    }
}
