<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Conversation extends Model
{
    public const FOLDER_INBOX = 'inbox';

    public const FOLDER_REQUESTS = 'requests';

    public const FOLDER_SPAM = 'spam';

    protected $fillable = [
        'participant_one_id',
        'participant_two_id',
        'booking_id',
        'folder',
        'is_accepted',
        'initiated_by',
        'spam_score',
        'spam_reason',
        'last_message_at',
        'is_blocked',
        'blocked_by',
    ];

    protected function casts(): array
    {
        return [
            'last_message_at' => 'datetime',
            'is_blocked' => 'boolean',
            'is_accepted' => 'boolean',
            'spam_score' => 'integer',
        ];
    }

    public function participantOne(): BelongsTo
    {
        return $this->belongsTo(User::class, 'participant_one_id');
    }

    public function participantTwo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'participant_two_id');
    }

    public function initiator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'initiated_by');
    }

    public function blocker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'blocked_by');
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)->orderBy('created_at');
    }

    public function latestMessage(): HasOne
    {
        return $this->hasOne(Message::class)->latestOfMany();
    }

    public function hasParticipant(int $userId): bool
    {
        return $this->participant_one_id === $userId || $this->participant_two_id === $userId;
    }

    public function otherParticipantFor(int $userId): ?User
    {
        if ($this->participant_one_id === $userId) {
            return $this->participantTwo;
        }

        if ($this->participant_two_id === $userId) {
            return $this->participantOne;
        }

        return null;
    }

    public static function between(int $userAId, int $userBId, ?int $bookingId = null): self
    {
        [$first, $second] = $userAId < $userBId ? [$userAId, $userBId] : [$userBId, $userAId];

        $existing = self::where('participant_one_id', $first)
            ->where('participant_two_id', $second)
            ->first();

        if ($existing) {
            if ($bookingId && ! $existing->booking_id) {
                $existing->update([
                    'booking_id' => $bookingId,
                    'folder' => self::FOLDER_INBOX,
                    'is_accepted' => true,
                ]);
            }

            return $existing;
        }

        $hasBooking = $bookingId !== null || Booking::query()
            ->where(function ($q) use ($userAId, $userBId) {
                $q->where('student_id', $userAId)->where('tutor_id', $userBId);
            })
            ->orWhere(function ($q) use ($userAId, $userBId) {
                $q->where('student_id', $userBId)->where('tutor_id', $userAId);
            })
            ->exists();

        return self::create([
            'participant_one_id' => $first,
            'participant_two_id' => $second,
            'booking_id' => $bookingId,
            'folder' => $hasBooking ? self::FOLDER_INBOX : self::FOLDER_REQUESTS,
            'is_accepted' => $hasBooking,
            'initiated_by' => $userAId,
            'spam_score' => 0,
        ]);
    }
}
