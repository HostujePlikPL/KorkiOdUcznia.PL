<?php

namespace App\Services;

use App\Models\PlatformNotification;
use App\Models\User;

class NotificationService
{
    public static function send(User|int $recipient, string $type, string $title, string $body, ?string $actionUrl = null, array $data = []): PlatformNotification
    {
        $userId = $recipient instanceof User ? $recipient->id : $recipient;

        return PlatformNotification::create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'action_url' => $actionUrl,
            'data' => $data,
        ]);
    }
}
