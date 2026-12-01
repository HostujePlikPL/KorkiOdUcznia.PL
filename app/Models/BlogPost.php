<?php

namespace App\Models;

use App\Services\SafeUploadService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class BlogPost extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'subject_id',
        'title',
        'slug',
        'excerpt',
        'content',
        'cover_image_path',
        'difficulty_level',
        'reading_time_minutes',
        'tags',
        'views_count',
        'likes_count',
        'comments_count',
        'is_featured',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'tags' => 'array',
            'reading_time_minutes' => 'integer',
            'views_count' => 'integer',
            'likes_count' => 'integer',
            'comments_count' => 'integer',
            'is_featured' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function comments(): MorphMany
    {
        return $this->morphMany(Comment::class, 'commentable');
    }

    public function likes(): MorphMany
    {
        return $this->morphMany(Like::class, 'likeable');
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(Report::class, 'reportable');
    }

    public function getCoverUrlAttribute(): ?string
    {
        return SafeUploadService::publicUrl($this->cover_image_path);
    }
}
