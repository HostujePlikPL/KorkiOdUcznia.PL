<?php

namespace Tests\Feature;

use App\Models\Answer;
use App\Models\BlogPost;
use App\Models\ForumTopic;
use App\Models\Question;
use App\Models\Role;
use App\Models\Subject;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ForumBlogAndEnhancedTasksTest extends TestCase
{
    use RefreshDatabase;

    private User $author;

    private User $reader;

    private User $moderator;

    private Subject $math;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class]);

        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();
        $modRole = Role::where('slug', Role::MODERATOR)->firstOrFail();

        $this->author = User::factory()->create(['points' => 0]);
        $this->author->roles()->attach($studentRole->id);

        $this->reader = User::factory()->create(['points' => 0]);
        $this->reader->roles()->attach($studentRole->id);

        $this->moderator = User::factory()->create();
        $this->moderator->roles()->attach($modRole->id);

        $this->math = Subject::where('slug', 'matematyka')->firstOrFail();
    }

    public function test_user_can_publish_blog_post_and_receive_likes_and_comments(): void
    {
        $this->get(route('blog.index'))->assertStatus(200);

        $this->actingAs($this->author)->post(route('blog.store'), [
            'subject_id' => $this->math->id,
            'title' => 'Wzory skróconego mnożenia bez wkuwania na pamięć',
            'content' => "## Wyjaśnienie geometryczne\nRozpisz kwadrat o boku a + b na cztery mniejsze prostokąty i dodaj ich pola.",
            'difficulty_level' => 'podstawowy',
            'tags' => ['algebra', 'matura'],
        ])->assertRedirect();

        $post = BlogPost::firstOrFail();
        $this->assertEquals(30, $this->author->fresh()->points);

        $this->actingAs($this->reader)->post(route('blog.like', $post->id))->assertRedirect();
        $this->actingAs($this->reader)->post(route('blog.comments.store', $post->id), [
            'body' => 'Super wytłumaczone na rysunku!',
        ])->assertRedirect();

        $this->assertEquals(1, $post->fresh()->likes_count);
        $this->assertEquals(1, $post->fresh()->comments_count);
        $this->assertEquals(35, $this->author->fresh()->points);
    }

    public function test_forum_topic_replies_notifications_and_moderator_lock(): void
    {
        $this->get(route('forum.index'))->assertStatus(200);

        $this->actingAs($this->author)->post(route('forum.store'), [
            'category' => 'matura_egzaminy',
            'subject_id' => $this->math->id,
            'title' => 'Który zbiór zadań na maturę rozszerzoną polecacie?',
            'body' => 'Zastanawiam się między Kiełbasą a zbiorem Pazdro — co lepiej przerobić?',
        ])->assertRedirect();

        $topic = ForumTopic::firstOrFail();
        $this->assertEquals(10, $this->author->fresh()->points);

        $this->actingAs($this->reader)->post(route('forum.posts.store', $topic->id), [
            'body' => 'Zdecydowanie warto połączyć oba zbiory i robić arkusze z ostatnich 5 lat.',
        ])->assertRedirect();

        $this->assertEquals(1, $topic->fresh()->replies_count);
        $this->assertEquals(10, $this->reader->fresh()->points);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $this->author->id,
            'type' => 'forum_reply',
        ]);

        // Moderator zamyka wątek
        $this->actingAs($this->moderator)->post(route('admin.community.forum.lock', $topic->id))->assertRedirect();
        $this->assertTrue($topic->fresh()->is_locked);

        // Próba odpowiedzi w zamkniętym wątku jest odrzucona
        $this->actingAs($this->reader)->post(route('forum.posts.store', $topic->id), [
            'body' => 'Odpowiedź po zamknięciu',
        ])->assertSessionHas('error');
    }

    public function test_enhanced_task_with_urgency_difficulty_hint_and_related_blog(): void
    {
        BlogPost::create([
            'user_id' => $this->author->id,
            'subject_id' => $this->math->id,
            'title' => 'Jak liczyć pochodne krok po kroku',
            'slug' => 'jak-liczyc-pochodne-krok-po-kroku',
            'excerpt' => 'Podstawy rachunku różniczkowego.',
            'content' => 'Treść artykułu o pochodnych na poziomie rozszerzonym.',
            'difficulty_level' => 'rozszerzony',
            'reading_time_minutes' => 4,
            'status' => 'published',
        ]);

        $this->actingAs($this->reader)->post(route('community.store'), [
            'subject_id' => $this->math->id,
            'title' => 'Jak obliczyć pochodną funkcji złożonej sin(2x^2)?',
            'body' => 'Jutro mam kartkówkę z analizy i gubię się przy pochodnej wnętrza funkcji.',
            'grade_level' => 'Matura rozszerzona',
            'difficulty' => 'trudne',
            'is_urgent' => true,
        ])->assertRedirect();

        $question = Question::firstOrFail();
        $this->assertSame('trudne', $question->difficulty);
        $this->assertTrue($question->is_urgent);

        $this->actingAs($this->author)->post(route('community.answers.store', $question->id), [
            'body' => 'Pamiętaj o regule łańcuchowej: pochodna sin(u) to cos(u) * u\'!',
            'answer_type' => 'hint',
        ])->assertRedirect();

        $answer = Answer::firstOrFail();
        $this->assertSame('hint', $answer->answer_type);

        $this->get(route('community.show', $question->slug))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Community/Show')
                ->where('question.is_urgent', true)
                ->has('relatedBlogs', 1)
                ->where('answers.0.answer_type', 'hint')
            );
    }
}
