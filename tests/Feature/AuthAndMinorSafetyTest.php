<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthAndMinorSafetyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class]);
    }

    public function test_public_pages_render_successfully(): void
    {
        $this->get('/')->assertStatus(200);
        $this->get('/tutors')->assertStatus(200);
        $this->get('/community')->assertStatus(200);
    }

    public function test_minor_registration_requires_guardian_email_and_sets_pending_consent(): void
    {
        $minorBirthDate = now()->subYears(15)->format('Y-m-d');

        $this->post('/register', [
            'name' => 'Kasia Młoda',
            'email' => 'kasia@example.pl',
            'password' => 'Haslo1234',
            'password_confirmation' => 'Haslo1234',
            'account_mode' => 'student',
            'date_of_birth' => $minorBirthDate,
            'accept_terms' => true,
        ])->assertSessionHasErrors('guardian_email');

        $this->post('/register', [
            'name' => 'Kasia Młoda',
            'email' => 'kasia@example.pl',
            'password' => 'Haslo1234',
            'password_confirmation' => 'Haslo1234',
            'account_mode' => 'student',
            'date_of_birth' => $minorBirthDate,
            'guardian_email' => 'rodzic.kasi@example.pl',
            'accept_terms' => true,
        ])->assertRedirect(route('student.dashboard'));

        $user = User::where('email', 'kasia@example.pl')->firstOrFail();
        $this->assertTrue($user->is_minor);
        $this->assertSame('pending', $user->guardian_consent_status);
        $this->assertSame('rodzic.kasi@example.pl', $user->guardian_email);
    }

    public function test_dual_mode_user_can_access_student_and_tutor_dashboards(): void
    {
        $this->post('/register', [
            'name' => 'Dual User',
            'email' => 'dual@example.pl',
            'password' => 'Haslo1234',
            'password_confirmation' => 'Haslo1234',
            'account_mode' => 'both',
            'date_of_birth' => now()->subYears(20)->format('Y-m-d'),
            'accept_terms' => true,
        ])->assertRedirect(route('student.dashboard'));

        $this->get(route('student.dashboard'))->assertStatus(200);
        $this->get(route('tutor.dashboard'))->assertStatus(200);
    }

    public function test_banned_user_cannot_login(): void
    {
        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();
        $user = User::factory()->create([
            'is_banned' => true,
            'ban_reason' => 'Spam testowy',
        ]);
        $user->roles()->attach($studentRole->id);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
    }
}
