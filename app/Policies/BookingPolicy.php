<?php

namespace App\Policies;

use App\Models\Booking;
use App\Models\User;

class BookingPolicy
{
    public function view(User $user, Booking $booking): bool
    {
        return $booking->student_id === $user->id
            || $booking->tutor_id === $user->id
            || $user->hasPermission('bookings.manage');
    }

    public function updateStatus(User $user, Booking $booking): bool
    {
        return $booking->tutor_id === $user->id || $user->hasPermission('bookings.manage');
    }

    public function cancel(User $user, Booking $booking): bool
    {
        return ($booking->student_id === $user->id || $booking->tutor_id === $user->id)
            && in_array($booking->status, [Booking::STATUS_PENDING, Booking::STATUS_CONFIRMED], true);
    }

    public function reschedule(User $user, Booking $booking): bool
    {
        return ($booking->student_id === $user->id || $booking->tutor_id === $user->id)
            && in_array($booking->status, [Booking::STATUS_PENDING, Booking::STATUS_CONFIRMED], true);
    }

    public function enterClassroom(User $user, Booking $booking): bool
    {
        return ($booking->student_id === $user->id || $booking->tutor_id === $user->id)
            && in_array($booking->status, [Booking::STATUS_CONFIRMED, Booking::STATUS_COMPLETED], true);
    }

    public function review(User $user, Booking $booking): bool
    {
        return $booking->student_id === $user->id
            && $booking->status === Booking::STATUS_COMPLETED
            && ! $booking->review()->exists();
    }
}
