<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Subject;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminRbacAndModerationTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $moderator;

    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class]);

        $this->student = User::factory()->create();
        $this->student->roles()->attach(Role::where('slug', Role::STUDENT)->firstOrFail()->id);

        $this->moderator = User::factory()->create();
        $this->moderator->roles()->attach(Role::where('slug', Role::MODERATOR)->firstOrFail()->id);

        $this->superAdmin = User::factory()->create();
        $this->superAdmin->roles()->attach(Role::where('slug', Role::SUPER_ADMIN)->firstOrFail()->id);
    }

    public function test_student_cannot_access_admin_panel(): void
    {
        $this->actingAs($this->student)->get(route('admin.dashboard'))->assertStatus(403);
    }

    public function test_moderator_is_blocked_from_financial_data_settings_and_role_changes(): void
    {
        $this->actingAs($this->moderator)
            ->get(route('admin.dashboard'))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->where('financeSummary', null)
            );

        $this->actingAs($this->moderator)->get(route('admin.reports.index'))->assertStatus(200);
        $this->actingAs($this->moderator)->get(route('admin.community.index'))->assertStatus(200);

        // Zablokowane dla Moderatora
        $this->actingAs($this->moderator)->get(route('admin.settings.index'))->assertStatus(403);
        $this->actingAs($this->moderator)->put(route('admin.users.roles', $this->student->id), [
            'roles' => [Role::ADMIN],
        ])->assertStatus(403);
    }

    public function test_super_admin_can_manage_settings_subjects_and_records_logs(): void
    {
        $this->actingAs($this->superAdmin)
            ->get(route('admin.dashboard'))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->where('financeSummary.commission_percent', 12)
            );

        // Dodanie nowego nieużywanego przedmiotu i jego usunięcie
        $this->actingAs($this->superAdmin)->post(route('admin.subjects.store'), [
            'name' => 'Filozofia',
            'icon' => 'BookOpen',
            'color' => '#2563EB',
            'sort_order' => 20,
        ])->assertRedirect();

        $philosophy = Subject::where('name', 'Filozofia')->firstOrFail();
        $this->actingAs($this->superAdmin)->delete(route('admin.subjects.destroy', $philosophy->id))->assertRedirect();
        $this->assertDatabaseMissing('subjects', ['id' => $philosophy->id]);

        $this->assertDatabaseHas('admin_activity_logs', [
            'actor_id' => $this->superAdmin->id,
            'action' => 'subject.created',
        ]);
    }
}
