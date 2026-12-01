<?php

namespace Tests\Feature;

use App\Models\Badge;
use App\Models\Booking;
use App\Models\ClassroomSession;
use App\Models\Subject;
use App\Models\TutorProfile;
use App\Models\User;
use App\Services\SafeUploadService;
use Database\Seeders\BadgeSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Database\Seeders\TaskSetSeeder;
use Database\Seeders\UserAndTutorSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BadgesClassroomAndVisualProfilesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([
            RolePermissionSeeder::class,
            SubjectAndSettingsSeeder::class,
            UserAndTutorSeeder::class,
            BadgeSeeder::class,
            TaskSetSeeder::class,
        ]);
    }

    public function test_ceo_beta_and_one_year_badges_are_seeded_and_admin_can_grant_or_revoke(): void
    {
        $ceo = User::where('email', 'admin@korkioducznia.pl')->firstOrFail();
        $ceo->load('badges');

        $slugs = $ceo->badges->pluck('slug')->all();
        $this->assertContains(Badge::SLUG_CEO, $slugs);
        $this->assertContains(Badge::SLUG_BETA_TESTER, $slugs);
        $this->assertContains(Badge::SLUG_ONE_YEAR, $slugs);

        $student = User::where('email', 'michal.uczen@korkioducznia.pl')->firstOrFail();
        $pioneer = Badge::where('slug', Badge::SLUG_PIONEER)->firstOrFail();

        $this->actingAs($ceo)
            ->post(route('admin.users.badges.grant', $student->id), [
                'badge_id' => $pioneer->id,
                'note' => 'Wyróżnienie testowe',
            ])
            ->assertRedirect();

        $this->assertTrue($student->fresh()->badges->contains('slug', Badge::SLUG_PIONEER));

        $this->actingAs($ceo)
            ->delete(route('admin.users.badges.revoke', [$student->id, $pioneer->id]))
            ->assertRedirect();

        $this->assertFalse($student->fresh()->badges->contains('slug', Badge::SLUG_PIONEER));
    }

    public function test_classroom_supports_tutor_time_management_agenda_and_completion(): void
    {
        $tutor = User::where('email', 'zuzanna.korepetytor@korkioducznia.pl')->firstOrFail();
        $student = User::where('email', 'michal.uczen@korkioducznia.pl')->firstOrFail();
        $subject = Subject::firstOrFail();

        $booking = Booking::create([
            'booking_code' => 'KOU-TEST-TIME1',
            'student_id' => $student->id,
            'tutor_id' => $tutor->id,
            'subject_id' => $subject->id,
            'scheduled_start_at' => now()->addHour(),
            'scheduled_end_at' => now()->addHours(2),
            'duration_minutes' => 60,
            'hourly_rate_snapshot' => 65,
            'total_price_snapshot' => 65,
            'status' => Booking::STATUS_CONFIRMED,
            'topic' => 'Funkcja kwadratowa i delty',
            'classroom_token' => Str::random(36),
        ]);

        ClassroomSession::create([
            'booking_id' => $booking->id,
            'webrtc_provider' => 'standby',
            'recording_enabled' => false,
        ]);

        $tutorAgenda = [
            ['id' => 'a1', 'title' => 'Powtórka wzorów', 'duration_minutes' => 15, 'status' => 'done'],
            ['id' => 'a2', 'title' => 'Zadania z delty', 'duration_minutes' => 45, 'status' => 'active'],
        ];
        $tutorTimer = [
            'status' => 'running',
            'accumulated_seconds' => 300,
            'started_timestamp_ms' => 1700000000000,
            'extended_minutes' => 10,
            'current_phase' => 'Zadania z delty',
            'break_until_ms' => null,
        ];

        $this->actingAs($tutor)
            ->post(route('classroom.save', $booking->classroom_token), [
                'shared_notes' => 'Delta = b^2 - 4ac',
                'homework_notes' => 'Zadania 1-4 ze strony 18',
                'whiteboard_data' => '[]',
                'agenda_items' => $tutorAgenda,
                'timer_state' => $tutorTimer,
                'lesson_checklist' => [
                    ['id' => 'c1', 'text' => 'Rozwiązać 3 równania', 'done' => true],
                ],
            ])
            ->assertRedirect();

        // Uczeń zapisuje własne notatki — nie powinien nadpisać zegara ani agendy korepetytora
        $this->actingAs($student)
            ->post(route('classroom.save', $booking->classroom_token), [
                'shared_notes' => 'Delta = b^2 - 4ac + moje notatki',
                'timer_state' => ['status' => 'idle', 'accumulated_seconds' => 0],
                'agenda_items' => [['id' => 'hack', 'title' => 'Inne', 'duration_minutes' => 5, 'status' => 'pending']],
            ])
            ->assertRedirect();

        $session = $booking->classroomSession()->firstOrFail();
        $this->assertSame('Delta = b^2 - 4ac + moje notatki', $session->shared_notes);
        $this->assertSame('Zadania 1-4 ze strony 18', $session->homework_notes);
        $this->assertSame(10, $session->timer_state['extended_minutes']);
        $this->assertSame('Zadania z delty', $session->agenda_items[1]['title']);

        $this->actingAs($tutor)
            ->post(route('classroom.complete', $booking->classroom_token))
            ->assertRedirect();

        $this->assertSame(Booking::STATUS_COMPLETED, $booking->fresh()->status);
    }

    public function test_tutor_time_settings_and_visual_tutor_profile_render(): void
    {
        $tutor = User::where('email', 'zuzanna.korepetytor@korkioducznia.pl')->firstOrFail();

        $this->actingAs($tutor)
            ->post(route('tutor.calendar.time-settings'), [
                'break_between_lessons_minutes' => 15,
                'min_lesson_duration' => 45,
                'max_lesson_duration' => 120,
                'response_time_minutes' => 10,
            ])
            ->assertRedirect();

        $profile = TutorProfile::where('user_id', $tutor->id)->firstOrFail();
        $this->assertSame(15, $profile->break_between_lessons_minutes);
        $this->assertSame(10, $profile->response_time_minutes);

        $this->get(route('tutors.show', $tutor->id))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Marketplace/Show')
                ->where('tutor.break_between_lessons_minutes', 15)
                ->where('tutor.response_time_minutes', 10)
                ->has('tutor.badges')
                ->has('tutor.lesson_formats')
                ->has('tutor.rating_breakdown')
            );
    }

    public function test_avatar_and_cover_upload_work_safely_with_or_without_fileinfo(): void
    {
        if (extension_loaded('fileinfo')) {
            Storage::fake('public');
        }
        $student = User::where('email', 'michal.uczen@korkioducznia.pl')->firstOrFail();

        // Prawidłowy 1x1 przezroczysty PNG
        $validPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');

        $avatarFile = UploadedFile::fake()->createWithContent('avatar.png', $validPng);
        $this->actingAs($student)
            ->post(route('account.avatar'), ['avatar' => $avatarFile])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $profile = $student->profile()->firstOrFail();
        $this->assertNotNull($profile->avatar_path);
        $this->assertTrue(SafeUploadService::exists($profile->avatar_path, 'public'));

        $coverFile = UploadedFile::fake()->createWithContent('cover.png', $validPng);
        $this->actingAs($student)
            ->post(route('account.cover'), ['cover' => $coverFile])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertNotNull($profile->fresh()->cover_path);
        $this->assertTrue(SafeUploadService::exists($profile->fresh()->cover_path, 'public'));

        // Podrobiony plik .png niebędący obrazem musi zostać odrzucony
        $fakeExeAsPng = UploadedFile::fake()->createWithContent('evil.png', 'MZ-not-a-real-png');
        $this->actingAs($student)
            ->post(route('account.avatar'), ['avatar' => $fakeExeAsPng])
            ->assertSessionHasErrors('avatar');

        SafeUploadService::deleteIfExists($profile->fresh()->avatar_path, 'public');
        SafeUploadService::deleteIfExists($profile->fresh()->cover_path, 'public');
    }

    public function test_user_and_guest_can_save_dark_mode_ui_scale_and_language_preferences(): void
    {
        $student = User::where('email', 'michal.uczen@korkioducznia.pl')->firstOrFail();

        $this->actingAs($student)
            ->put(route('account.preferences.update'), [
                'theme' => 'dark',
                'ui_scale' => 115,
                'locale' => 'en',
                'reduced_motion' => true,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $profile = $student->profile()->firstOrFail();
        $this->assertSame('dark', $profile->theme);
        $this->assertSame(115, $profile->ui_scale);
        $this->assertSame('en', $profile->locale);
        $this->assertTrue($profile->reduced_motion);

        $this->actingAs($student->fresh())
            ->get(route('account.settings'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('preferences.theme', 'dark')
                ->where('preferences.ui_scale', 115)
                ->where('preferences.locale', 'en')
                ->where('preferences.reduced_motion', true)
            );

        // Szybki zapis dla gościa (sesja)
        $this->app['auth']->logout();
        $this->post(route('preferences.display'), [
            'theme' => 'dark',
            'ui_scale' => 122,
            'locale' => 'en',
        ])->assertRedirect();

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('preferences.theme', 'dark')
                ->where('preferences.ui_scale', 122)
                ->where('preferences.locale', 'en')
            );
    }

    public function test_classroom_live_sync_write_lock_image_upload_task_sets_and_webrtc_signaling(): void
    {
        $tutor = User::where('email', 'zuzanna.korepetytor@korkioducznia.pl')->firstOrFail();
        $student = User::where('email', 'michal.uczen@korkioducznia.pl')->firstOrFail();
        $subject = Subject::firstOrFail();

        $booking = Booking::create([
            'booking_code' => 'KOU-LIVE-SYNC',
            'student_id' => $student->id,
            'tutor_id' => $tutor->id,
            'subject_id' => $subject->id,
            'scheduled_start_at' => now()->addHour(),
            'scheduled_end_at' => now()->addHours(2),
            'duration_minutes' => 60,
            'hourly_rate_snapshot' => 65,
            'total_price_snapshot' => 65,
            'status' => Booking::STATUS_CONFIRMED,
            'topic' => 'Tablica i WebRTC live',
            'classroom_token' => Str::random(36),
        ]);

        // Korepetytor wchodzi do klasy i widzi gotowe zbiory zadań
        $this->actingAs($tutor)
            ->get(route('classroom.show', $booking->classroom_token))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Classroom/Show')
                ->has('taskSets')
            );

        // Korepetytor wysyła rysunek, naszykowane zadanie i blokuje pisanie uczniowi
        $boardJson = json_encode([['tool' => 'pen', 'color' => '#2563EB', 'size' => 3, 'points' => [['x' => 10, 'y' => 10], ['x' => 50, 'y' => 50]]]]);
        $this->actingAs($tutor)
            ->postJson(route('classroom.save', $booking->classroom_token), [
                'whiteboard_data' => $boardJson,
                'board_locked' => true,
                'prepared_tasks' => [
                    ['id' => 't1', 'title' => 'Zadanie z lekcji', 'content' => 'Oblicz x^2 = 9'],
                ],
            ])
            ->assertOk()
            ->assertJson([
                'ok' => true,
                'board_locked' => true,
                'board_version' => 2,
            ]);

        // Uczeń otrzymuje zaktualizowaną tablicę i zadania przez /sync
        $this->actingAs($student)
            ->getJson(route('classroom.sync', $booking->classroom_token).'?since_board_version=1')
            ->assertOk()
            ->assertJson([
                'ok' => true,
                'board_locked' => true,
                'board_version' => 2,
                'whiteboard_data' => $boardJson,
            ]);

        // Gdy tablica jest zablokowana, uczeń nie może jej nadpisać (423 Locked)
        $this->actingAs($student)
            ->postJson(route('classroom.save', $booking->classroom_token), [
                'whiteboard_data' => '[]',
            ])
            ->assertStatus(423)
            ->assertJson(['locked' => true]);

        // Korepetytor może wgrać zdjęcie na tablicę i zapisać własny zbiór zadań
        $validPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');
        $uploadRes = $this->actingAs($tutor)
            ->postJson(route('classroom.upload-image', $booking->classroom_token), [
                'image' => UploadedFile::fake()->createWithContent('zadanie.png', $validPng),
            ])
            ->assertOk()
            ->assertJson(['ok' => true]);

        $uploadedUrl = $uploadRes->json('url');
        $this->assertNotEmpty($uploadedUrl);
        if (str_contains((string) $uploadedUrl, '/storage/')) {
            $rel = Str::after((string) $uploadedUrl, '/storage/');
            SafeUploadService::deleteIfExists($rel, 'public');
        }

        $this->actingAs($tutor)
            ->postJson(route('classroom.task-sets.store', $booking->classroom_token), [
                'title' => 'Mój własny zestaw zadań',
                'level' => 'szkola_srednia',
                'tasks' => [
                    ['id' => 'c1', 'title' => 'Zadanie A', 'content' => 'Treść zadania A'],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('taskSet.title', 'Mój własny zestaw zadań');

        // Sygnalizacja WebRTC P2P: korepetytor wysyła offer, uczeń odbiera ją w /sync
        $this->actingAs($tutor)
            ->postJson(route('classroom.signal', $booking->classroom_token), [
                'type' => 'offer',
                'peer_id' => 'tutor-abc',
                'cam' => true,
                'mic' => true,
                'payload' => ['type' => 'offer', 'sdp' => 'v=0-dummy-sdp'],
            ])
            ->assertOk();

        $this->actingAs($student)
            ->getJson(route('classroom.sync', $booking->classroom_token).'?since_signal_seq=0')
            ->assertOk()
            ->assertJsonPath('rtc.peers.tutor.cam', true)
            ->assertJsonPath('rtc.peers.tutor.mic', true)
            ->assertJsonPath('rtc.signals.0.type', 'offer');

        // Paczkowane ICE candidates działają i nie mieszają ról
        $this->actingAs($student)
            ->postJson(route('classroom.signal', $booking->classroom_token), [
                'type' => 'ice',
                'peer_id' => 'student-xyz',
                'target_peer_id' => 'tutor-abc',
                'payload' => ['candidates' => [['candidate' => 'candidate:1 1 UDP 123 127.0.0.1 5000 typ host']]],
            ])
            ->assertOk();
    }
}
