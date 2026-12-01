<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\TutorAvailability;
use App\Models\TutorProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TutorAvailabilityController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $slots = TutorAvailability::query()
            ->where('tutor_id', $user->id)
            ->orderBy('is_recurring', 'desc')
            ->orderBy('day_of_week')
            ->orderBy('specific_date')
            ->orderBy('start_time')
            ->get()
            ->map(fn (TutorAvailability $av) => [
                'id' => $av->id,
                'day_of_week' => $av->day_of_week,
                'specific_date' => $av->specific_date?->format('Y-m-d'),
                'start_time' => substr((string) $av->start_time, 0, 5),
                'end_time' => substr((string) $av->end_time, 0, 5),
                'is_recurring' => $av->is_recurring,
                'is_active' => $av->is_active,
            ]);

        // Wszystkie zaakceptowane i oczekujące lekcje w kalendarzu (ostatnie 7 dni + kolejne 45 dni)
        $calendarBookings = Booking::query()
            ->where('tutor_id', $user->id)
            ->whereIn('status', [Booking::STATUS_CONFIRMED, Booking::STATUS_PENDING])
            ->where('scheduled_start_at', '>=', now()->subDays(7)->startOfDay())
            ->where('scheduled_start_at', '<=', now()->addDays(45)->endOfDay())
            ->with(['student.profile', 'subject'])
            ->orderBy('scheduled_start_at')
            ->get()
            ->map(fn (Booking $b) => [
                'id' => $b->id,
                'booking_code' => $b->booking_code,
                'student_id' => $b->student_id,
                'student_name' => $b->student->name,
                'student_avatar' => $b->student->avatar_url,
                'subject_name' => $b->subject->name,
                'topic' => $b->topic,
                'date_iso' => $b->scheduled_start_at->format('Y-m-d'),
                'date' => $b->scheduled_start_at->format('d.m.Y'),
                'time_range' => $b->scheduled_start_at->format('H:i').' – '.$b->scheduled_end_at->format('H:i'),
                'duration_minutes' => $b->duration_minutes,
                'status' => $b->status,
                'classroom_token' => $b->classroom_token,
            ]);

        $tutorProfile = TutorProfile::firstOrCreate(
            ['user_id' => $user->id],
            ['hourly_rate' => 50, 'min_lesson_duration' => 45, 'max_lesson_duration' => 90]
        );

        return Inertia::render('Tutor/Calendar', [
            'slots' => $slots,
            'upcomingBookings' => $calendarBookings,
            'timeSettings' => [
                'break_between_lessons_minutes' => (int) ($tutorProfile->break_between_lessons_minutes ?? 10),
                'min_lesson_duration' => (int) ($tutorProfile->min_lesson_duration ?? 45),
                'max_lesson_duration' => (int) ($tutorProfile->max_lesson_duration ?? 90),
                'response_time_minutes' => (int) ($tutorProfile->response_time_minutes ?? 15),
            ],
        ]);
    }

    public function updateTimeSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'break_between_lessons_minutes' => ['required', 'integer', 'in:0,5,10,15,20,30'],
            'min_lesson_duration' => ['required', 'integer', 'in:30,45,60'],
            'max_lesson_duration' => ['required', 'integer', 'in:60,90,120', 'gte:min_lesson_duration'],
            'response_time_minutes' => ['required', 'integer', 'in:5,10,15,30,60,120'],
        ]);

        TutorProfile::updateOrCreate(
            ['user_id' => $request->user()->id],
            $validated
        );

        return back()->with('success', 'Zapisano preferencje czasu lekcji i przerw między zajęciami.');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'is_recurring' => ['required', 'boolean'],
            'day_of_week' => ['nullable', 'integer', 'between:1,7'],
            'specific_date' => ['nullable', 'date', 'after_or_equal:today'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
        ], [
            'end_time.after' => 'Godzina zakończenia musi być późniejsza niż godzina rozpoczęcia.',
        ]);

        if ($validated['is_recurring'] && empty($validated['day_of_week'])) {
            return back()->withErrors(['day_of_week' => 'Wybierz dzień tygodnia dla stałego terminu.']);
        }

        if (! $validated['is_recurring'] && empty($validated['specific_date'])) {
            return back()->withErrors(['specific_date' => 'Wybierz konkretną datę dla terminu jednorazowego.']);
        }

        TutorAvailability::create([
            'tutor_id' => $request->user()->id,
            'day_of_week' => $validated['is_recurring'] ? $validated['day_of_week'] : null,
            'specific_date' => $validated['is_recurring'] ? null : $validated['specific_date'],
            'start_time' => $validated['start_time'].':00',
            'end_time' => $validated['end_time'].':00',
            'is_recurring' => (bool) $validated['is_recurring'],
            'is_active' => true,
        ]);

        return back()->with('success', 'Dodano przedział dostępności do kalendarza.');
    }

    public function toggle(Request $request, TutorAvailability $availability): RedirectResponse
    {
        abort_unless($availability->tutor_id === $request->user()->id, 403);
        $availability->update(['is_active' => ! $availability->is_active]);

        return back()->with('info', $availability->is_active ? 'Termin aktywowany.' : 'Termin tymczasowo wyłączony.');
    }

    public function destroy(Request $request, TutorAvailability $availability): RedirectResponse
    {
        abort_unless($availability->tutor_id === $request->user()->id, 403);
        $availability->delete();

        return back()->with('info', 'Usunięto termin z kalendarza.');
    }
}
