<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\PlatformSetting;
use App\Models\Review;
use App\Models\Subject;
use App\Models\TutorProfile;
use App\Models\TutorSubject;
use App\Services\ActivityLogger;
use App\Services\BadgeService;
use App\Services\NotificationService;
use App\Services\StripeConnectService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TutorDashboardController extends Controller
{
    public function dashboard(Request $request): Response
    {
        $user = $request->user();
        BadgeService::syncAutomaticBadges($user);
        $profile = $this->ensureTutorProfile($user);

        $pendingBookings = Booking::query()
            ->where('tutor_id', $user->id)
            ->where('status', Booking::STATUS_PENDING)
            ->with(['student.profile', 'subject'])
            ->orderBy('scheduled_start_at')
            ->limit(5)
            ->get()
            ->map(fn (Booking $b) => $this->formatBooking($b));

        $upcomingBookings = Booking::query()
            ->where('tutor_id', $user->id)
            ->where('status', Booking::STATUS_CONFIRMED)
            ->where('scheduled_start_at', '>=', now())
            ->with(['student.profile', 'subject'])
            ->orderBy('scheduled_start_at')
            ->limit(5)
            ->get()
            ->map(fn (Booking $b) => $this->formatBooking($b));

        $completedEarnings = (float) Booking::where('tutor_id', $user->id)
            ->where('status', Booking::STATUS_COMPLETED)
            ->sum('total_price_snapshot');

        $commissionPercent = (float) PlatformSetting::getValue('platform_commission_percent', 12);

        $stats = [
            'pending_count' => Booking::where('tutor_id', $user->id)->where('status', Booking::STATUS_PENDING)->count(),
            'upcoming_count' => Booking::where('tutor_id', $user->id)->where('status', Booking::STATUS_CONFIRMED)->where('scheduled_start_at', '>=', now())->count(),
            'completed_count' => Booking::where('tutor_id', $user->id)->where('status', Booking::STATUS_COMPLETED)->count(),
            'rating_avg' => (float) $profile->rating_avg,
            'reviews_count' => (int) $profile->reviews_count,
            'estimated_gross' => $completedEarnings,
            'estimated_net' => round($completedEarnings * (1 - $commissionPercent / 100), 2),
        ];

        return Inertia::render('Tutor/Dashboard', [
            'tutorProfile' => [
                'is_verified' => $profile->is_verified,
                'is_visible' => $profile->is_visible,
                'is_accepting_students' => $profile->is_accepting_students,
                'hourly_rate' => (float) $profile->hourly_rate,
                'subjects_count' => $profile->tutorSubjects()->count(),
            ],
            'pendingBookings' => $pendingBookings,
            'upcomingBookings' => $upcomingBookings,
            'stats' => $stats,
        ]);
    }

    public function editProfile(Request $request, StripeConnectService $stripe): Response
    {
        $user = $request->user();
        $profile = $this->ensureTutorProfile($user);
        $profile->load('tutorSubjects.subject');

        $subjects = Subject::where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug']);

        return Inertia::render('Tutor/Profile', [
            'tutorProfile' => [
                'headline' => $profile->headline ?? '',
                'achievements_highlight' => $profile->achievements_highlight ?? '',
                'bio' => $profile->bio ?? '',
                'teaching_style' => $profile->teaching_style ?? '',
                'lesson_formats' => $profile->lesson_formats ?? [],
                'hourly_rate' => (float) $profile->hourly_rate,
                'min_lesson_duration' => $profile->min_lesson_duration,
                'max_lesson_duration' => $profile->max_lesson_duration,
                'response_time_minutes' => (int) ($profile->response_time_minutes ?? 15),
                'break_between_lessons_minutes' => (int) ($profile->break_between_lessons_minutes ?? 10),
                'education_levels' => $profile->education_levels ?? [],
                'is_accepting_students' => $profile->is_accepting_students,
                'is_verified' => $profile->is_verified,
                'is_promoted' => $profile->isActivelyPromoted(),
                'promotion_plan' => $profile->promotion_plan,
                'promoted_until' => $profile->promoted_until?->format('d.m.Y H:i'),
                'subjects' => $profile->tutorSubjects->map(fn ($ts) => [
                    'id' => $ts->id,
                    'subject_id' => $ts->subject_id,
                    'subject_name' => $ts->subject->name,
                    'level' => $ts->level,
                    'price_per_hour' => $ts->price_per_hour ? (float) $ts->price_per_hour : (float) $profile->hourly_rate,
                    'description' => $ts->description ?? '',
                ]),
            ],
            'availableSubjects' => $subjects,
            'priceLimits' => [
                'min' => (float) PlatformSetting::getValue('min_lesson_price', 25),
                'max' => (float) PlatformSetting::getValue('max_lesson_price', 250),
            ],
            'payoutAccount' => $this->formatPayoutAccount($profile, $stripe),
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $minPrice = (float) PlatformSetting::getValue('min_lesson_price', 25);
        $maxPrice = (float) PlatformSetting::getValue('max_lesson_price', 250);

        $validated = $request->validate([
            'headline' => ['required', 'string', 'min:8', 'max:180'],
            'achievements_highlight' => ['nullable', 'string', 'max:160'],
            'bio' => ['required', 'string', 'min:20', 'max:2000'],
            'teaching_style' => ['nullable', 'string', 'max:1000'],
            'lesson_formats' => ['nullable', 'array', 'max:8'],
            'lesson_formats.*' => ['string', 'max:60'],
            'hourly_rate' => ['required', 'numeric', "min:{$minPrice}", "max:{$maxPrice}"],
            'min_lesson_duration' => ['required', 'integer', 'in:30,45,60'],
            'max_lesson_duration' => ['required', 'integer', 'in:60,90,120', 'gte:min_lesson_duration'],
            'response_time_minutes' => ['nullable', 'integer', 'in:5,10,15,30,60,120'],
            'break_between_lessons_minutes' => ['nullable', 'integer', 'in:0,5,10,15,20,30'],
            'education_levels' => ['required', 'array', 'min:1'],
            'is_accepting_students' => ['boolean'],
        ]);

        $profile = $this->ensureTutorProfile($request->user());
        $profile->update([
            'headline' => $validated['headline'],
            'achievements_highlight' => $validated['achievements_highlight'] ?? null,
            'bio' => $validated['bio'],
            'teaching_style' => $validated['teaching_style'] ?? null,
            'lesson_formats' => $validated['lesson_formats'] ?? $profile->lesson_formats,
            'hourly_rate' => $validated['hourly_rate'],
            'min_lesson_duration' => $validated['min_lesson_duration'],
            'max_lesson_duration' => $validated['max_lesson_duration'],
            'response_time_minutes' => $validated['response_time_minutes'] ?? $profile->response_time_minutes ?? 15,
            'break_between_lessons_minutes' => $validated['break_between_lessons_minutes'] ?? $profile->break_between_lessons_minutes ?? 10,
            'education_levels' => $validated['education_levels'],
            'is_accepting_students' => (bool) ($validated['is_accepting_students'] ?? true),
        ]);

        ActivityLogger::logUser($request->user(), 'tutor.profile_updated', 'Zaktualizowano profil korepetytora.', [], $request);

        return back()->with('success', 'Profil korepetytora został zapisany.');
    }

    public function addSubject(Request $request): RedirectResponse
    {
        $minPrice = (float) PlatformSetting::getValue('min_lesson_price', 25);
        $maxPrice = (float) PlatformSetting::getValue('max_lesson_price', 250);

        $validated = $request->validate([
            'subject_id' => ['required', 'exists:subjects,id'],
            'level' => ['required', 'in:szkola_podstawowa,szkola_srednia,matura_podstawowa,matura_rozszerzona,studia'],
            'price_per_hour' => ['required', 'numeric', "min:{$minPrice}", "max:{$maxPrice}"],
            'description' => ['nullable', 'string', 'max:300'],
        ]);

        $profile = $this->ensureTutorProfile($request->user());

        TutorSubject::updateOrCreate(
            [
                'tutor_profile_id' => $profile->id,
                'subject_id' => $validated['subject_id'],
                'level' => $validated['level'],
            ],
            [
                'price_per_hour' => $validated['price_per_hour'],
                'description' => $validated['description'] ?? null,
            ]
        );

        return back()->with('success', 'Przedmiot został dodany do Twojej oferty.');
    }

    public function removeSubject(Request $request, TutorSubject $tutorSubject): RedirectResponse
    {
        $profile = $this->ensureTutorProfile($request->user());
        abort_unless($tutorSubject->tutor_profile_id === $profile->id, 403);

        $tutorSubject->delete();

        return back()->with('info', 'Usunięto przedmiot z oferty.');
    }

    public function bookings(Request $request): Response
    {
        $user = $request->user();
        $status = $request->query('status');

        $query = Booking::query()
            ->where('tutor_id', $user->id)
            ->with(['student.profile', 'subject', 'statusHistory'])
            ->orderByDesc('scheduled_start_at');

        if ($status) {
            $query->where('status', $status);
        }

        $bookings = $query->paginate(12)->withQueryString()->through(fn (Booking $b) => $this->formatBooking($b));

        return Inertia::render('Tutor/Bookings', [
            'bookings' => $bookings,
            'statusFilter' => $status ?? '',
        ]);
    }

    public function students(Request $request): Response
    {
        $tutorId = $request->user()->id;

        $students = Booking::query()
            ->where('tutor_id', $tutorId)
            ->with(['student.profile', 'subject'])
            ->get()
            ->groupBy('student_id')
            ->map(function ($bookings) {
                $student = $bookings->first()->student;

                return [
                    'id' => $student->id,
                    'name' => $student->name,
                    'avatar_url' => $student->avatar_url,
                    'city' => $student->profile?->city,
                    'grade_level' => $student->profile?->grade_level,
                    'lessons_count' => $bookings->count(),
                    'completed_count' => $bookings->where('status', Booking::STATUS_COMPLETED)->count(),
                    'subjects' => $bookings->pluck('subject.name')->unique()->values()->all(),
                    'last_lesson_at' => $bookings->sortByDesc('scheduled_start_at')->first()?->scheduled_start_at->format('d.m.Y'),
                ];
            })
            ->values();

        return Inertia::render('Tutor/Students', [
            'students' => $students,
        ]);
    }

    public function earnings(Request $request, StripeConnectService $stripe): Response
    {
        $user = $request->user();
        $profile = $this->ensureTutorProfile($user);
        $commissionPercent = (float) PlatformSetting::getValue('platform_commission_percent', 12);

        $completed = Booking::query()
            ->where('tutor_id', $user->id)
            ->where('status', Booking::STATUS_COMPLETED)
            ->with(['student', 'subject'])
            ->orderByDesc('completed_at')
            ->get();

        $paidLessonPayments = Payment::query()
            ->where('recipient_id', $user->id)
            ->where('type', Payment::TYPE_LESSON)
            ->where('status', Payment::STATUS_PAID)
            ->get();

        $tipsReceived = Payment::query()
            ->where('recipient_id', $user->id)
            ->where('type', Payment::TYPE_TIP)
            ->where('status', Payment::STATUS_PAID)
            ->with(['payer', 'booking.subject'])
            ->orderByDesc('paid_at')
            ->get();

        $grossTotal = (float) $completed->sum('total_price_snapshot');
        $commissionTotal = round($grossTotal * ($commissionPercent / 100), 2);
        $netTotal = round($grossTotal - $commissionTotal, 2);
        $tipsTotal = (float) $tipsReceived->sum('net_amount_pln');

        return Inertia::render('Tutor/Earnings', [
            'summary' => [
                'gross_total' => $grossTotal,
                'commission_percent' => $commissionPercent,
                'commission_total' => $commissionTotal,
                'net_total' => $netTotal,
                'paid_total' => (float) $paidLessonPayments->sum('net_amount_pln'),
                'tips_total' => $tipsTotal,
                'completed_lessons' => $completed->count(),
            ],
            'lessons' => $completed->map(fn (Booking $b) => [
                'id' => $b->id,
                'booking_code' => $b->booking_code,
                'student_name' => $b->student->name,
                'subject_name' => $b->subject->name,
                'duration_minutes' => $b->duration_minutes,
                'gross_amount' => (float) $b->total_price_snapshot,
                'net_amount' => round((float) $b->total_price_snapshot * (1 - $commissionPercent / 100), 2),
                'payment_status' => $b->payment_status,
                'tip_amount' => (float) $b->tip_amount,
                'completed_at' => ($b->completed_at ?? $b->scheduled_end_at)->format('d.m.Y H:i'),
            ]),
            'tips' => $tipsReceived->map(fn (Payment $p) => [
                'id' => $p->id,
                'payment_code' => $p->payment_code,
                'payer_name' => $p->payer->name,
                'subject_name' => $p->booking?->subject?->name ?? 'Korepetycje',
                'amount_pln' => (float) $p->net_amount_pln,
                'note' => $p->note,
                'paid_at' => $p->paid_at?->format('d.m.Y H:i'),
            ]),
            'payoutAccount' => $this->formatPayoutAccount($profile, $stripe),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatPayoutAccount(TutorProfile $profile, StripeConnectService $stripe): array
    {
        return [
            'stripe_configured' => $stripe->isConfigured(),
            'is_connected' => filled($profile->stripe_account_id),
            'details_submitted' => (bool) $profile->stripe_details_submitted,
            'payouts_enabled' => (bool) $profile->stripe_payouts_enabled,
            'bank_last4' => $profile->stripe_bank_last4,
            'bank_name' => $profile->stripe_bank_name,
            'connected_at' => $profile->stripe_connected_at?->format('d.m.Y H:i'),
        ];
    }

    public function reviews(Request $request): Response
    {
        $reviews = Review::query()
            ->where('tutor_id', $request->user()->id)
            ->with(['student.profile', 'booking.subject'])
            ->orderByDesc('created_at')
            ->paginate(10)
            ->through(fn (Review $r) => [
                'id' => $r->id,
                'rating' => $r->rating,
                'comment' => $r->comment,
                'tutor_reply' => $r->tutor_reply,
                'tutor_replied_at' => $r->tutor_replied_at?->format('d.m.Y H:i'),
                'student_name' => $r->student->name,
                'student_avatar' => $r->student->avatar_url,
                'subject_name' => $r->booking?->subject?->name,
                'created_at' => $r->created_at->format('d.m.Y'),
            ]);

        return Inertia::render('Tutor/Reviews', [
            'reviews' => $reviews,
        ]);
    }

    public function replyToReview(Request $request, Review $review): RedirectResponse
    {
        abort_unless($review->tutor_id === $request->user()->id, 403);

        $validated = $request->validate([
            'tutor_reply' => ['required', 'string', 'min:3', 'max:600'],
        ]);

        $review->update([
            'tutor_reply' => $validated['tutor_reply'],
            'tutor_replied_at' => now(),
        ]);

        NotificationService::send(
            $review->student_id,
            'review_reply',
            'Korepetytor odpowiedział na Twoją opinię',
            "{$request->user()->name} odpowiedział(a) na Twoją opinię.",
            route('tutors.show', $request->user()->id)
        );

        return back()->with('success', 'Odpowiedź na opinię została opublikowana.');
    }

    private function ensureTutorProfile($user): TutorProfile
    {
        return TutorProfile::firstOrCreate(
            ['user_id' => $user->id],
            [
                'headline' => 'Uczeń-korepetytor na KorkiOdUcznia.pl',
                'hourly_rate' => 50.00,
                'education_levels' => ['szkola_srednia'],
            ]
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function formatBooking(Booking $b): array
    {
        return [
            'id' => $b->id,
            'booking_code' => $b->booking_code,
            'student_id' => $b->student_id,
            'student_name' => $b->student->name,
            'student_avatar' => $b->student->avatar_url,
            'subject_name' => $b->subject->name,
            'scheduled_start_at' => $b->scheduled_start_at->format('d.m.Y H:i'),
            'scheduled_start_iso' => $b->scheduled_start_at->format('Y-m-d\TH:i'),
            'duration_minutes' => $b->duration_minutes,
            'total_price' => (float) $b->total_price_snapshot,
            'status' => $b->status,
            'topic' => $b->topic,
            'student_notes' => $b->student_notes,
            'tutor_notes' => $b->tutor_notes,
            'classroom_token' => $b->classroom_token,
            'can_enter_classroom' => in_array($b->status, [Booking::STATUS_CONFIRMED, Booking::STATUS_COMPLETED], true),
        ];
    }
}
