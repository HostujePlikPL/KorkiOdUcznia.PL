<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminBookingController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status');
        $search = $request->query('search');

        $query = Booking::query()
            ->with(['student', 'tutor', 'subject', 'statusHistory.changer'])
            ->orderByDesc('scheduled_start_at');

        if ($status) {
            $query->where('status', $status);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('booking_code', 'like', "%{$search}%")
                    ->orWhereHas('student', fn ($sq) => $sq->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('tutor', fn ($tq) => $tq->where('name', 'like', "%{$search}%"));
            });
        }

        $bookings = $query->paginate(15)->withQueryString()->through(fn (Booking $b) => [
            'id' => $b->id,
            'booking_code' => $b->booking_code,
            'student_name' => $b->student->name,
            'student_email' => $b->student->email,
            'tutor_name' => $b->tutor->name,
            'tutor_email' => $b->tutor->email,
            'subject_name' => $b->subject->name,
            'scheduled_start_at' => $b->scheduled_start_at->format('d.m.Y H:i'),
            'duration_minutes' => $b->duration_minutes,
            'total_price' => (float) $b->total_price_snapshot,
            'status' => $b->status,
            'topic' => $b->topic,
            'history' => $b->statusHistory->map(fn ($h) => [
                'from_status' => $h->from_status,
                'to_status' => $h->to_status,
                'changer_name' => $h->changer?->name ?? 'System',
                'note' => $h->note,
                'created_at' => $h->created_at?->format('d.m.Y H:i'),
            ])->values()->all(),
        ]);

        return Inertia::render('Admin/Bookings/Index', [
            'bookings' => $bookings,
            'filters' => ['status' => $status ?? '', 'search' => $search ?? ''],
        ]);
    }

    public function updateStatus(Request $request, Booking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,confirmed,cancelled,completed,no_show'],
            'note' => ['nullable', 'string', 'max:300'],
        ]);

        $from = $booking->status;
        $booking->update(['status' => $validated['status']]);

        BookingStatusHistory::create([
            'booking_id' => $booking->id,
            'from_status' => $from,
            'to_status' => $validated['status'],
            'changed_by' => $request->user()->id,
            'note' => $validated['note'] ?? 'Zmiana statusu przez administratora.',
            'created_at' => now(),
        ]);

        ActivityLogger::logAdmin($request->user(), 'booking.status_changed', "Zmieniono status rezerwacji {$booking->booking_code} z {$from} na {$validated['status']}.", Booking::class, $booking->id, [], $request);

        return back()->with('success', 'Status rezerwacji został zaktualizowany.');
    }
}
