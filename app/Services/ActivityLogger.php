<?php

namespace App\Services;

use App\Models\AdminActivityLog;
use App\Models\User;
use App\Models\UserActivityLog;
use Illuminate\Http\Request;

class ActivityLogger
{
    public static function logUser(User $user, string $action, string $description, array $metadata = [], ?Request $request = null): void
    {
        $req = $request ?? request();

        UserActivityLog::create([
            'user_id' => $user->id,
            'action' => $action,
            'description' => $description,
            'metadata' => $metadata,
            'ip_address' => $req?->ip(),
            'created_at' => now(),
        ]);
    }

    public static function logAdmin(?User $actor, string $action, string $description, ?string $targetType = null, ?int $targetId = null, array $metadata = [], ?Request $request = null): void
    {
        $req = $request ?? request();

        AdminActivityLog::create([
            'actor_id' => $actor?->id,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'description' => $description,
            'metadata' => $metadata,
            'ip_address' => $req?->ip(),
            'user_agent' => $req?->userAgent(),
            'created_at' => now(),
        ]);
    }
}
