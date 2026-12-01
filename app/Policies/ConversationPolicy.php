<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\User;

class ConversationPolicy
{
    public function view(User $user, Conversation $conversation): bool
    {
        return $conversation->hasParticipant($user->id);
    }

    public function sendMessage(User $user, Conversation $conversation): bool
    {
        return $conversation->hasParticipant($user->id) && ! $conversation->is_blocked;
    }

    public function block(User $user, Conversation $conversation): bool
    {
        return $conversation->hasParticipant($user->id);
    }
}
