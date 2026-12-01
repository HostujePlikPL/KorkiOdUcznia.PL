<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\ClassroomSession;
use App\Models\Conversation;
use App\Models\Review;
use App\Models\TutorProfile;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\BadgeService;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BookingController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $student = $request->user();

        $validated = $request->validate([
            'tutor_id' => ['required', 'integer', 'exists:users,id'],
            'subject_id' => ['required', 'integer', 'exists:subjects,id'],
            'scheduled_start_at' => ['required', 'date', 'after:now'],
            'duration_minutes' => ['required', 'integer', 'in:30,45,60,90,120'],
            'topic' => ['required', 'string', 'min:3', 'max:200'],
            'student_notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'scheduled_start_at.after' => 'Termin lekcji musi znajdować się w przyszłości.',
        ]);

        if ((int) $validated['tutor_id'] === $student->id) {
            throw ValidationException::withMessages([
                'tutor_id' => 'Nie możesz zarezerwować lekcji u samego siebie.',
            ]);
        }

        $startAt = Carbon::parse($validated['scheduled_start_at']);
        $endAt = $startAt->copy()->addMinutes((int) $validated['duration_minutes']);

        $booking = DB::transaction(function () use ($validated, $student, $startAt, $endAt) {
            // Blokada pesymistyczna wiersza korepetytora w MySQL zapobiegająca podwójnej rezerwacji
            $tutor = User::whereKey($validated['tutor_id'])->lockForUpdate()->firstOrFail();

            if (! $tutor->can_teach || ! $tutor->is_active || $tutor->is_banned) {
                throw ValidationException::withMessages([
                    'tutor_id' => 'Wybrany korepetytor jest obecnie niedostępny.',
                ]);
            }

            $tutorProfile = TutorProfile::where('user_id', $tutor->id)->first();
            if (! $tutorProfile || ! $tutorProfile->is_accepting_students) {
                throw ValidationException::withMessages([
                    'tutor_id' => 'Ten korepetytor nie przyjmuje obecnie nowych rezerwacji.',
                ]);
            }

            $hasConflict = Booking::query()
                ->where('tutor_id', $tutor->id)
                ->whereIn('status', [Booking::STATUS_PENDING, Booking::STATUS_CONFIRMED])
                ->where('scheduled_start_at', '<', $endAt)
                ->where('scheduled_end_at', '>', $startAt)
                ->lockForUpdate()
                ->exists();

            if ($hasConflict) {
                throw ValidationException::withMessages([
                    'scheduled_start_at' => 'Ten termin jest już zajęty lub koliduje z inną rezerwacją korepetytora. Wybierz inną godzinę.',
                ]);
            }

            $subjectPivot = $tutorProfile->tutorSubjects()
                ->where('subject_id', $validated['subject_id'])
                ->first();

            $hourlyRate = $subjectPivot?->price_per_hour ?? $tutorProfile->hourly_rate;
            $totalPrice = round(((float) $hourlyRate * (int) $validated['duration_minutes']) / 60, 2);

            $booking = Booking::create([
                'booking_code' => 'KOU-'.now()->format('Y').'-'.strtoupper(Str::random(5)),
                'student_id' => $student->id,
                'tutor_id' => $tutor->id,
                'subject_id' => $validated['subject_id'],
                'scheduled_start_at' => $startAt,
                'scheduled_end_at' => $endAt,
                'duration_minutes' => $validated['duration_minutes'],
                'hourly_rate_snapshot' => $hourlyRate,
                'total_price_snapshot' => $totalPrice,
                'status' => Booking::STATUS_PENDING,
                'topic' => $validated['topic'],
                'student_notes' => $validated['student_notes'] ?? null,
                'classroom_token' => Str::random(36),
            ]);

            BookingStatusHistory::create([
                'booking_id' => $booking->id,
                'from_status' => null,
                'to_status' => Booking::STATUS_PENDING,
                'changed_by' => $student->id,
                'note' => 'Uczeń złożył prośbę o rezerwację lekcji.',
                'created_at' => now(),
            ]);

            ClassroomSession::create([
                'booking_id' => $booking->id,
                'webrtc_provider' => 'standby',
                'recording_enabled' => false,
            ]);

            // Jeśli wcześniej była rozmowa w folderze "Prośby", rezerwacja korepetycji promuje ją do Odebranych
            [$p1, $p2] = $student->id < $tutor->id ? [$student->id, $tutor->id] : [$tutor->id, $student->id];
            Conversation::where('participant_one_id', $p1)
                ->where('participant_two_id', $p2)
                ->where('folder', Conversation::FOLDER_REQUESTS)
                ->update([
                    'folder' => Conversation::FOLDER_INBOX,
                    'is_accepted' => true,
                    'booking_id' => $booking->id,
                ]);

            return $booking;
        });

        ActivityLogger::logUser($student, 'booking.created', "Zarezerwowano lekcję ({$booking->booking_code}).", [
            'booking_id' => $booking->id,
        ], $request);

        NotificationService::send(
            $booking->tutor_id,
            'booking_new',
            'Nowa prośba o lekcję!',
            "{$student->name} chce zarezerwować lekcję na {$startAt->format('d.m.Y H:i')}.",
            route('tutor.bookings')
        );

        return redirect()->route('student.lessons')->with('success', "Rezerwacja {$booking->booking_code} została wysłana do korepetytora!");
    }

    public function confirm(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('updateStatus', $booking);

        if ($booking->status !== Booking::STATUS_PENDING) {
            return back()->with('error', 'Można potwierdzić tylko rezerwacje ze statusem Oczekująca.');
        }

        $this->transition($booking, Booking::STATUS_CONFIRMED, $request->user()->id, 'Korepetytor potwierdził termin lekcji.');
        $booking->update(['confirmed_at' => now()]);

        NotificationService::send(
            $booking->student_id,
            'booking_confirmed',
            'Lekcja potwierdzona!',
            "Twoja lekcja ({$booking->booking_code}) została potwierdzona.",
            route('student.lessons')
        );

        return back()->with('success', 'Rezerwacja została potwierdzona.');
    }

    public function complete(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('updateStatus', $booking);

        if ($booking->status !== Booking::STATUS_CONFIRMED) {
            return back()->with('error', 'Tylko potwierdzoną lekcję można oznaczyć jako zakończoną.');
        }

        DB::transaction(function () use ($booking, $request) {
            $this->transition($booking, Booking::STATUS_COMPLETED, $request->user()->id, 'Lekcja oznaczona jako zakończona.');
            $booking->update(['completed_at' => now()]);

            TutorProfile::where('user_id', $booking->tutor_id)->increment('lessons_completed_count');
        });

        BadgeService::syncAutomaticBadges($booking->tutor);
        BadgeService::syncAutomaticBadges($booking->student);

        NotificationService::send(
            $booking->student_id,
            'booking_completed',
            'Lekcja zakończona — wystaw opinię!',
            "Lekcja {$booking->booking_code} została zakończona. Możesz teraz ocenić korepetytora.",
            route('student.lessons')
        );

        return back()->with('success', 'Lekcja została oznaczona jako zakończona.');
    }

    public function markNoShow(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('updateStatus', $booking);

        if (! in_array($booking->status, [Booking::STATUS_CONFIRMED, Booking::STATUS_PENDING], true)) {
            return back()->with('error', 'Nie można zmienić statusu tej rezerwacji.');
        }

        $this->transition($booking, Booking::STATUS_NO_SHOW, $request->user()->id, 'Oznaczono lekcję jako nieodbytą.');

        return back()->with('info', 'Oznaczono lekcję jako nieodbytą.');
    }

    public function cancel(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('cancel', $booking);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:3', 'max:500'],
        ]);

        $this->transition($booking, Booking::STATUS_CANCELLED, $request->user()->id, 'Anulowano: '.$validated['reason']);
        $booking->update([
            'cancellation_reason' => $validated['reason'],
            'cancelled_by' => $request->user()->id,
            'cancelled_at' => now(),
        ]);

        $recipientId = $request->user()->id === $booking->student_id ? $booking->tutor_id : $booking->student_id;
        NotificationService::send(
            $recipientId,
            'booking_cancelled',
            'Rezerwacja została anulowana',
            "{$request->user()->name} anulował(a) lekcję {$booking->booking_code}.",
            $recipientId === $booking->tutor_id ? route('tutor.bookings') : route('student.lessons')
        );

        return back()->with('info', 'Rezerwacja została anulowana.');
    }

    public function reschedule(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('reschedule', $booking);

        $validated = $request->validate([
            'scheduled_start_at' => ['required', 'date', 'after:now'],
        ]);

        $newStart = Carbon::parse($validated['scheduled_start_at']);
        $newEnd = $newStart->copy()->addMinutes($booking->duration_minutes);

        DB::transaction(function () use ($booking, $newStart, $newEnd, $request) {
            User::whereKey($booking->tutor_id)->lockForUpdate()->firstOrFail();

            $conflict = Booking::query()
                ->where('tutor_id', $booking->tutor_id)
                ->where('id', '!=', $booking->id)
                ->whereIn('status', [Booking::STATUS_PENDING, Booking::STATUS_CONFIRMED])
                ->where('scheduled_start_at', '<', $newEnd)
                ->where('scheduled_end_at', '>', $newStart)
                ->lockForUpdate()
                ->exists();

            if ($conflict) {
                throw ValidationException::withMessages([
                    'scheduled_start_at' => 'Wybrany nowy termin koliduje z inną rezerwacją korepetytora.',
                ]);
            }

            $oldDate = $booking->scheduled_start_at->format('d.m.Y H:i');
            $previousStatus = $booking->status;

            $booking->update([
                'scheduled_start_at' => $newStart,
                'scheduled_end_at' => $newEnd,
                'status' => Booking::STATUS_PENDING,
            ]);

            BookingStatusHistory::create([
                'booking_id' => $booking->id,
                'from_status' => $previousStatus,
                'to_status' => Booking::STATUS_PENDING,
                'changed_by' => $request->user()->id,
                'note' => "Zmiana terminu z {$oldDate} na {$newStart->format('d.m.Y H:i')}.",
                'created_at' => now(),
            ]);
        });

        $recipientId = $request->user()->id === $booking->student_id ? $booking->tutor_id : $booking->student_id;
        NotificationService::send(
            $recipientId,
            'booking_rescheduled',
            'Zmieniono termin lekcji',
            "{$request->user()->name} zaproponował(a) nowy termin dla {$booking->booking_code}: {$newStart->format('d.m.Y H:i')}.",
            $recipientId === $booking->tutor_id ? route('tutor.bookings') : route('student.lessons')
        );

        return back()->with('success', 'Termin lekcji został zmieniony i przekazany do akceptacji.');
    }

    public function storeReview(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('review', $booking);

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        DB::transaction(function () use ($booking, $validated, $request) {
            Review::create([
                'booking_id' => $booking->id,
                'student_id' => $request->user()->id,
                'tutor_id' => $booking->tutor_id,
                'rating' => $validated['rating'],
                'comment' => $validated['comment'],
                'is_visible' => true,
            ]);

            $stats = Review::where('tutor_id', $booking->tutor_id)
                ->where('is_visible', true)
                ->selectRaw('AVG(rating) as avg_rating, COUNT(*) as total_count')
                ->first();

            TutorProfile::where('user_id', $booking->tutor_id)->update([
                'rating_avg' => round((float) ($stats->avg_rating ?? 0), 2),
                'reviews_count' => (int) ($stats->total_count ?? 0),
            ]);
        });

        NotificationService::send(
            $booking->tutor_id,
            'new_review',
            'Otrzymałeś nową opinię!',
            "{$request->user()->name} ocenił(a) lekcję na {$validated['rating']}/5.",
            route('tutor.reviews')
        );

        return back()->with('success', 'Dziękujemy za wystawienie opinii!');
    }

    private function transition(Booking $booking, string $toStatus, int $actorId, string $note): void
    {
        $fromStatus = $booking->status;
        $booking->update(['status' => $toStatus]);

        BookingStatusHistory::create([
            'booking_id' => $booking->id,
            'from_status' => $fromStatus,
            'to_status' => $toStatus,
            'changed_by' => $actorId,
            'note' => $note,
            'created_at' => now(),
        ]);
    }
}
