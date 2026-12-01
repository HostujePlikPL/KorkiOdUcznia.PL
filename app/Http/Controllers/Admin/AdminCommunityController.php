<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Answer;
use App\Models\BlogPost;
use App\Models\Comment;
use App\Models\ForumTopic;
use App\Models\Question;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminCommunityController extends Controller
{
    public function index(Request $request): Response
    {
        $questions = Question::query()
            ->with(['user', 'subject'])
            ->orderByDesc('created_at')
            ->limit(30)
            ->get()
            ->map(fn (Question $q) => [
                'id' => $q->id,
                'title' => $q->title,
                'slug' => $q->slug,
                'status' => $q->status,
                'subject_name' => $q->subject->name,
                'author_id' => $q->user_id,
                'author_name' => $q->user->name,
                'author_banned' => $q->user->is_banned,
                'answers_count' => $q->answers_count,
                'created_at' => $q->created_at->format('d.m.Y H:i'),
            ]);

        $answers = Answer::query()
            ->with(['user', 'question'])
            ->orderByDesc('created_at')
            ->limit(25)
            ->get()
            ->map(fn (Answer $a) => [
                'id' => $a->id,
                'excerpt' => Str::limit(strip_tags($a->body), 120),
                'question_title' => $a->question?->title ?? 'Usunięte pytanie',
                'author_id' => $a->user_id,
                'author_name' => $a->user->name,
                'is_hidden' => $a->is_hidden,
                'created_at' => $a->created_at->format('d.m.Y H:i'),
            ]);

        $comments = Comment::query()
            ->with('user')
            ->orderByDesc('created_at')
            ->limit(25)
            ->get()
            ->map(fn (Comment $c) => [
                'id' => $c->id,
                'body' => $c->body,
                'author_name' => $c->user->name,
                'is_hidden' => $c->is_hidden,
                'created_at' => $c->created_at->format('d.m.Y H:i'),
            ]);

        $blogPosts = BlogPost::query()
            ->with(['user', 'subject'])
            ->orderByDesc('created_at')
            ->limit(25)
            ->get()
            ->map(fn (BlogPost $b) => [
                'id' => $b->id,
                'title' => $b->title,
                'slug' => $b->slug,
                'status' => $b->status,
                'subject_name' => $b->subject->name,
                'author_name' => $b->user->name,
                'likes_count' => $b->likes_count,
                'created_at' => $b->created_at->format('d.m.Y H:i'),
            ]);

        $forumTopics = ForumTopic::query()
            ->with(['user', 'subject'])
            ->orderByDesc('created_at')
            ->limit(25)
            ->get()
            ->map(fn (ForumTopic $t) => [
                'id' => $t->id,
                'title' => $t->title,
                'slug' => $t->slug,
                'status' => $t->status,
                'is_locked' => $t->is_locked,
                'category' => $t->category,
                'author_name' => $t->user->name,
                'replies_count' => $t->replies_count,
                'created_at' => $t->created_at->format('d.m.Y H:i'),
            ]);

        return Inertia::render('Admin/Community/Index', [
            'questions' => $questions,
            'answers' => $answers,
            'comments' => $comments,
            'blogPosts' => $blogPosts,
            'forumTopics' => $forumTopics,
        ]);
    }

    public function toggleQuestion(Request $request, Question $question): RedirectResponse
    {
        $next = $question->status === 'hidden' ? 'open' : 'hidden';
        $question->update(['status' => $next]);

        ActivityLogger::logAdmin($request->user(), 'community.question_moderated', "Zmieniono widoczność pytania #{$question->id} na {$next}.", Question::class, $question->id, [], $request);

        return back()->with('info', $next === 'hidden' ? 'Pytanie zostało ukryte.' : 'Pytanie zostało przywrócone.');
    }

    public function deleteQuestion(Request $request, Question $question): RedirectResponse
    {
        $title = $question->title;
        $id = $question->id;
        $question->delete();

        ActivityLogger::logAdmin($request->user(), 'community.question_deleted', "Usunięto pytanie: {$title}", Question::class, $id, [], $request);

        return back()->with('warning', 'Pytanie zostało usunięte.');
    }

    public function toggleAnswer(Request $request, Answer $answer): RedirectResponse
    {
        $answer->update(['is_hidden' => ! $answer->is_hidden]);

        ActivityLogger::logAdmin($request->user(), 'community.answer_moderated', ($answer->is_hidden ? 'Ukryto' : 'Przywrócono')." odpowiedź #{$answer->id}.", Answer::class, $answer->id, [], $request);

        return back()->with('info', $answer->is_hidden ? 'Odpowiedź ukryta.' : 'Odpowiedź przywrócona.');
    }

    public function deleteAnswer(Request $request, Answer $answer): RedirectResponse
    {
        $id = $answer->id;
        $answer->question?->decrement('answers_count');
        $answer->delete();

        ActivityLogger::logAdmin($request->user(), 'community.answer_deleted', "Usunięto odpowiedź #{$id}.", Answer::class, $id, [], $request);

        return back()->with('warning', 'Odpowiedź została usunięta.');
    }

    public function deleteComment(Request $request, Comment $comment): RedirectResponse
    {
        $id = $comment->id;
        $comment->delete();

        ActivityLogger::logAdmin($request->user(), 'community.comment_deleted', "Usunięto komentarz #{$id}.", Comment::class, $id, [], $request);

        return back()->with('warning', 'Komentarz został usunięty.');
    }

    public function toggleBlogPost(Request $request, BlogPost $blogPost): RedirectResponse
    {
        $next = $blogPost->status === 'hidden' ? 'published' : 'hidden';
        $blogPost->update(['status' => $next]);

        ActivityLogger::logAdmin($request->user(), 'community.blog_moderated', "Zmieniono status poradnika #{$blogPost->id} na {$next}.", BlogPost::class, $blogPost->id, [], $request);

        return back()->with('info', $next === 'hidden' ? 'Artykuł został ukryty.' : 'Artykuł został opublikowany.');
    }

    public function deleteBlogPost(Request $request, BlogPost $blogPost): RedirectResponse
    {
        $title = $blogPost->title;
        $id = $blogPost->id;
        $blogPost->delete();

        ActivityLogger::logAdmin($request->user(), 'community.blog_deleted', "Usunięto poradnik: {$title}.", BlogPost::class, $id, [], $request);

        return back()->with('warning', 'Artykuł został usunięty.');
    }

    public function toggleForumTopic(Request $request, ForumTopic $forumTopic): RedirectResponse
    {
        $next = $forumTopic->status === 'hidden' ? 'open' : 'hidden';
        $forumTopic->update(['status' => $next]);

        ActivityLogger::logAdmin($request->user(), 'community.forum_moderated', "Zmieniono widoczność wątku #{$forumTopic->id} na {$next}.", ForumTopic::class, $forumTopic->id, [], $request);

        return back()->with('info', $next === 'hidden' ? 'Wątek został ukryty.' : 'Wątek został przywrócony.');
    }

    public function toggleForumLock(Request $request, ForumTopic $forumTopic): RedirectResponse
    {
        $forumTopic->update(['is_locked' => ! $forumTopic->is_locked]);

        ActivityLogger::logAdmin($request->user(), 'community.forum_locked', ($forumTopic->is_locked ? 'Zamknięto' : 'Otwarto')." wątek #{$forumTopic->id}.", ForumTopic::class, $forumTopic->id, [], $request);

        return back()->with('info', $forumTopic->is_locked ? 'Wątek zamknięty.' : 'Wątek otwarty.');
    }

    public function deleteForumTopic(Request $request, ForumTopic $forumTopic): RedirectResponse
    {
        $title = $forumTopic->title;
        $id = $forumTopic->id;
        $forumTopic->delete();

        ActivityLogger::logAdmin($request->user(), 'community.forum_deleted', "Usunięto wątek na forum: {$title}.", ForumTopic::class, $id, [], $request);

        return back()->with('warning', 'Wątek został usunięty.');
    }

    public function blockSpamAuthor(Request $request, User $user): RedirectResponse
    {
        if ($user->isAdminPanelMember()) {
            return back()->with('error', 'Nie można zablokować członka administracji z poziomu moderacji treści.');
        }

        $user->update([
            'is_banned' => true,
            'ban_reason' => 'Blokada za spam lub naruszenie zasad społeczności.',
            'banned_at' => now(),
        ]);

        Question::where('user_id', $user->id)->update(['status' => 'hidden']);
        Answer::where('user_id', $user->id)->update(['is_hidden' => true]);
        BlogPost::where('user_id', $user->id)->update(['status' => 'hidden']);
        ForumTopic::where('user_id', $user->id)->update(['status' => 'hidden']);

        ActivityLogger::logAdmin($request->user(), 'community.spam_blocked', "Zablokowano konto za spam i ukryto treści użytkownika {$user->name}.", User::class, $user->id, [], $request);

        return back()->with('warning', "Konto {$user->name} zostało zablokowane, a treści ukryte.");
    }
}
