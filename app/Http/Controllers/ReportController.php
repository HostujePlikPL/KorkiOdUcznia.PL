<?php

namespace App\Http\Controllers;

use App\Models\Answer;
use App\Models\BlogPost;
use App\Models\Comment;
use App\Models\ForumPost;
use App\Models\ForumTopic;
use App\Models\Message;
use App\Models\Question;
use App\Models\Report;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'reportable_type' => ['required', 'in:user,message,question,answer,comment,blog_post,forum_topic,forum_post'],
            'reportable_id' => ['required', 'integer'],
            'reason' => ['required', 'string', 'min:3', 'max:100'],
            'details' => ['nullable', 'string', 'max:1500'],
        ]);

        $map = [
            'user' => User::class,
            'message' => Message::class,
            'question' => Question::class,
            'answer' => Answer::class,
            'comment' => Comment::class,
            'blog_post' => BlogPost::class,
            'forum_topic' => ForumTopic::class,
            'forum_post' => ForumPost::class,
        ];

        $modelClass = $map[$validated['reportable_type']];
        $modelClass::findOrFail($validated['reportable_id']);

        Report::create([
            'reporter_id' => $request->user()->id,
            'reportable_type' => $modelClass,
            'reportable_id' => $validated['reportable_id'],
            'reason' => $validated['reason'],
            'details' => $validated['details'] ?? null,
            'status' => Report::STATUS_PENDING,
        ]);

        return back()->with('success', 'Zgłoszenie zostało przyjęte przez zespół moderacji.');
    }
}
