<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    public const TYPE_LESSON = 'lesson';

    public const TYPE_TIP = 'tip';

    public const TYPE_PROMOTION = 'promotion';

    public const STATUS_PAID = 'paid';

    public const STATUS_PENDING = 'pending';

    public const STATUS_REFUNDED = 'refunded';

    protected $fillable = [
        'payment_code',
        'booking_id',
        'payer_id',
        'recipient_id',
        'type',
        'amount_pln',
        'platform_fee_pln',
        'net_amount_pln',
        'payment_method',
        'stripe_checkout_session_id',
        'stripe_payment_intent_id',
        'stripe_transfer_id',
        'status',
        'note',
        'paid_at',
    ];

    protected function casts(): array
    {
        return [
            'amount_pln' => 'decimal:2',
            'platform_fee_pln' => 'decimal:2',
            'net_amount_pln' => 'decimal:2',
            'paid_at' => 'datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'payer_id');
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_id');
    }
}
