<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClassroomSession extends Model
{
    protected $fillable = [
        'booking_id',
        'shared_notes',
        'homework_notes',
        'whiteboard_data',
        'agenda_items',
        'timer_state',
        'lesson_checklist',
        'prepared_tasks',
        'rtc_state',
        'board_locked',
        'board_version',
        'webrtc_provider',
        'webrtc_room_id',
        'recording_enabled',
        'started_at',
        'ended_at',
    ];

    protected function casts(): array
    {
        return [
            'agenda_items' => 'array',
            'timer_state' => 'array',
            'lesson_checklist' => 'array',
            'prepared_tasks' => 'array',
            'rtc_state' => 'array',
            'board_locked' => 'boolean',
            'board_version' => 'integer',
            'recording_enabled' => 'boolean',
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}
