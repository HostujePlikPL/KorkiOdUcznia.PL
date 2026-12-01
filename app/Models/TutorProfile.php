<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TutorProfile extends Model
{
    protected $fillable = [
        'user_id',
        'headline',
        'achievements_highlight',
        'bio',
        'teaching_style',
        'lesson_formats',
        'hourly_rate',
        'min_lesson_duration',
        'max_lesson_duration',
        'response_time_minutes',
        'break_between_lessons_minutes',
        'education_levels',
        'is_verified',
        'verification_status',
        'verified_at',
        'verified_by',
        'is_visible',
        'is_accepting_students',
        'is_promoted',
        'promotion_plan',
        'promoted_until',
        'stripe_account_id',
        'stripe_details_submitted',
        'stripe_charges_enabled',
        'stripe_payouts_enabled',
        'stripe_bank_last4',
        'stripe_bank_name',
        'stripe_connected_at',
        'rating_avg',
        'reviews_count',
        'lessons_completed_count',
    ];

    protected function casts(): array
    {
        return [
            'hourly_rate' => 'decimal:2',
            'min_lesson_duration' => 'integer',
            'max_lesson_duration' => 'integer',
            'response_time_minutes' => 'integer',
            'break_between_lessons_minutes' => 'integer',
            'lesson_formats' => 'array',
            'education_levels' => 'array',
            'is_verified' => 'boolean',
            'verified_at' => 'datetime',
            'is_visible' => 'boolean',
            'is_accepting_students' => 'boolean',
            'is_promoted' => 'boolean',
            'promoted_until' => 'datetime',
            'stripe_details_submitted' => 'boolean',
            'stripe_charges_enabled' => 'boolean',
            'stripe_payouts_enabled' => 'boolean',
            'stripe_connected_at' => 'datetime',
            'rating_avg' => 'decimal:2',
            'reviews_count' => 'integer',
            'lessons_completed_count' => 'integer',
        ];
    }

    public function hasActivePayoutAccount(): bool
    {
        return filled($this->stripe_account_id) && (bool) $this->stripe_payouts_enabled;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function tutorSubjects(): HasMany
    {
        return $this->hasMany(TutorSubject::class);
    }

    public function subjects(): BelongsToMany
    {
        return $this->belongsToMany(Subject::class, 'tutor_subjects')
            ->withPivot(['id', 'level', 'price_per_hour', 'description'])
            ->withTimestamps();
    }

    public function isActivelyPromoted(): bool
    {
        return $this->is_promoted && ($this->promoted_until === null || $this->promoted_until->isFuture());
    }
}
