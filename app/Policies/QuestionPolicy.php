<?php

namespace App\Policies;

use App\Models\Question;
use App\Models\User;

class QuestionPolicy
{
    public function update(User $user, Question $question): bool
    {
        return $question->user_id === $user->id || $user->hasPermission('community.moderate');
    }

    public function delete(User $user, Question $question): bool
    {
        return $question->user_id === $user->id || $user->hasPermission('community.moderate');
    }

    public function markBestAnswer(User $user, Question $question): bool
    {
        return $question->user_id === $user->id || $user->hasPermission('community.moderate');
    }
}
