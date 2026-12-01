<?php

namespace App\Models;

use App\Services\SafeUploadService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuestionAttachment extends Model
{
    protected $fillable = [
        'question_id',
        'file_path',
        'file_name',
        'mime_type',
        'file_size',
    ];

    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
        ];
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }

    public function getUrlAttribute(): string
    {
        return (string) SafeUploadService::publicUrl($this->file_path);
    }
}
