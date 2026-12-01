<?php

namespace Tests\Feature;

use App\Models\Answer;
use App\Models\Conversation;
use App\Models\Question;
use App\Models\Role;
use App\Models\Subject;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CommunityAndMessagingTest extends TestCase
{
    use RefreshDatabase;

    private User $alice;

    private User $bob;

    private User $charlie;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class]);
        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();

        $this->alice = User::factory()->create();
        $this->alice->roles()->attach($studentRole->id);

        $this->bob = User::factory()->create();
        $this->bob->roles()->attach($studentRole->id);

        $this->charlie = User::factory()->create();
        $this->charlie->roles()->attach($studentRole->id);
    }

    public function test_community_question_answer_and_best_answer_points(): void
    {
        $math = Subject::where('slug', 'matematyka')->firstOrFail();

        $this->actingAs($this->alice)->post(route('community.store'), [
            'subject_id' => $math->id,
            'title' => 'Jak obliczyć pole trójkąta równobocznego?',
            'body' => 'Proszę o przypomnienie wzoru i wyprowadzenie go z twierdzenia Pitagorasa.',
            'grade_level' => 'Liceum',
        ])->assertRedirect();

        $question = Question::firstOrFail();
        $this->assertEquals(10, $this->alice->fresh()->points);

        $this->actingAs($this->bob)->post(route('community.answers.store', $question->id), [
            'body' => 'Pole wynosi (a^2 * sqrt(3)) / 4, ponieważ wysokość to (a * sqrt(3)) / 2.',
        ])->assertRedirect();

        $answer = Answer::firstOrFail();
        $this->assertEquals(15, $this->bob->fresh()->points);

        $this->actingAs($this->alice)->post(route('community.answers.best', [$question->id, $answer->id]))->assertRedirect();

        $this->assertEquals('solved', $question->fresh()->status);
        $this->assertEquals(40, $this->bob->fresh()->points); // 15 + 25
    }

    public function test_private_messaging_isolation_and_blocking(): void
    {
        $this->actingAs($this->alice)->post(route('messages.start'), [
            'recipient_id' => $this->bob->id,
        ])->assertRedirect();

        $conv = Conversation::firstOrFail();

        $this->actingAs($this->alice)->post(route('messages.store', $conv->id), [
            'body' => 'Cześć Bob, mam pytanie o zadanie!',
        ])->assertRedirect();

        $this->assertDatabaseHas('messages', [
            'conversation_id' => $conv->id,
            'body' => 'Cześć Bob, mam pytanie o zadanie!',
        ]);

        // Osoba trzecia nie może pisać w tej rozmowie
        $this->actingAs($this->charlie)->post(route('messages.store', $conv->id), [
            'body' => 'Nieuprawniona próba',
        ])->assertStatus(403);

        // Blokada rozmowy uniemożliwia dalsze wysyłanie
        $this->actingAs($this->bob)->post(route('messages.block', $conv->id))->assertRedirect();
        $this->actingAs($this->alice)->post(route('messages.store', $conv->id), [
            'body' => 'Wiadomość po blokadzie',
        ])->assertStatus(403);
    }
}
