<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Booking extends Model
{
    use SoftDeletes;

    public const STATUS_PENDING = 'pending';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_NO_SHOW = 'no_show';

    protected $fillable = [
        'booking_code',
        'student_id',
        'tutor_id',
        'subject_id',
        'scheduled_start_at',
        'scheduled_end_at',
        'duration_minutes',
        'hourly_rate_snapshot',
        'total_price_snapshot',
        'payment_status',
        'paid_at',
        'tip_amount',
        'status',
        'topic',
        'student_notes',
        'tutor_notes',
        'cancellation_reason',
        'cancelled_by',
        'cancelled_at',
        'rescheduled_from_id',
        'classroom_token',
        'confirmed_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'scheduled_start_at' => 'datetime',
            'scheduled_end_at' => 'datetime',
            'duration_minutes' => 'integer',
            'hourly_rate_snapshot' => 'decimal:2',
            'total_price_snapshot' => 'decimal:2',
            'paid_at' => 'datetime',
            'tip_amount' => 'decimal:2',
            'cancelled_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function tutor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'tutor_id');
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function statusHistory(): HasMany
    {
        return $this->hasMany(BookingStatusHistory::class)->orderByDesc('created_at');
    }

    public function classroomSession(): HasOne
    {
        return $this->hasOne(ClassroomSession::class);
    }

    public function review(): HasOne
    {
        return $this->hasOne(Review::class);
    }

    public function canceller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function rescheduledFrom(): BelongsTo
    {
        return $this->belongsTo(Booking::class, 'rescheduled_from_id');
    }
}
