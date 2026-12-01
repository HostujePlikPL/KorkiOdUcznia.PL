<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaskSet extends Model
{
    protected $fillable = [
        'subject_id',
        'created_by',
        'title',
        'level',
        'category',
        'description',
        'tasks',
        'is_public',
    ];

    protected function casts(): array
    {
        return [
            'tasks' => 'array',
            'is_public' => 'boolean',
        ];
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
