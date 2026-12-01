<?php

namespace App\Models;

use App\Services\SafeUploadService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserProfile extends Model
{
    protected $fillable = [
        'user_id',
        'avatar_path',
        'cover_path',
        'tagline',
        'bio',
        'school_type',
        'grade_level',
        'city',
        'timezone',
        'instagram_url',
        'tiktok_url',
        'youtube_url',
        'discord_handle',
        'website_url',
        'interests',
        'accent_color',
        'theme',
        'ui_scale',
        'locale',
        'reduced_motion',
        'show_age_publicly',
        'allow_direct_messages',
        'profile_visibility',
        'activity_streak',
    ];

    protected function casts(): array
    {
        return [
            'interests' => 'array',
            'ui_scale' => 'integer',
            'reduced_motion' => 'boolean',
            'show_age_publicly' => 'boolean',
            'allow_direct_messages' => 'boolean',
            'activity_streak' => 'integer',
        ];
    }

    public function getCoverUrlAttribute(): ?string
    {
        return SafeUploadService::publicUrl($this->cover_path);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
