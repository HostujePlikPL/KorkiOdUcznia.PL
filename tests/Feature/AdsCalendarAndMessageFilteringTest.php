<?php

namespace Tests\Feature;

use App\Models\AdPlacement;
use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Role;
use App\Models\Subject;
use App\Models\TutorProfile;
use App\Models\TutorSubject;
use App\Models\User;
use Database\Seeders\AdPlacementSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdsCalendarAndMessageFilteringTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $tutor;

    private User $admin;

    private User $moderator;

    private Subject $subject;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class, AdPlacementSeeder::class]);

        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();
        $tutorRole = Role::where('slug', Role::TUTOR)->firstOrFail();
        $adminRole = Role::where('slug', Role::ADMIN)->firstOrFail();
        $modRole = Role::where('slug', Role::MODERATOR)->firstOrFail();

        $this->student = User::factory()->create(['can_learn' => true]);
        $this->student->roles()->attach($studentRole->id);

        $this->tutor = User::factory()->create(['can_teach' => true, 'can_learn' => true]);
        $this->tutor->roles()->attach([$tutorRole->id, $studentRole->id]);

        $tp = TutorProfile::create([
            'user_id' => $this->tutor->id,
            'headline' => 'Korepetytor Matematyki',
            'hourly_rate' => 60.00,
            'is_visible' => true,
            'is_accepting_students' => true,
        ]);

        $this->subject = Subject::where('slug', 'matematyka')->firstOrFail();
        TutorSubject::create([
            'tutor_profile_id' => $tp->id,
            'subject_id' => $this->subject->id,
            'level' => 'szkola_srednia',
            'price_per_hour' => 60.00,
        ]);

        $this->admin = User::factory()->create();
        $this->admin->roles()->attach($adminRole->id);

        $this->moderator = User::factory()->create();
        $this->moderator->roles()->attach($modRole->id);
    }

    public function test_ads_management_impressions_and_click_tracking(): void
    {
        // Moderator nie ma dostępu do zarządzania reklamami
        $this->actingAs($this->moderator)->get(route('admin.ads.index'))->assertStatus(403);

        // Admin dodaje nową reklamę
        $this->actingAs($this->admin)->post(route('admin.ads.store'), [
            'title' => 'Nowy baner testowy',
            'slot_key' => 'student_dashboard',
            'ad_type' => 'internal_promo',
            'badge_text' => 'Reklama',
            'description' => 'Opis reklamy testowej',
            'cta_text' => 'Zobacz',
            'target_url' => '/tutors',
            'accent_color' => '#2563EB',
            'sort_order' => 1,
        ])->assertRedirect();

        $ad = AdPlacement::where('title', 'Nowy baner testowy')->firstOrFail();

        // Wyświetlenie panelu ucznia zlicza wyświetlenie reklamy
        $this->actingAs($this->student)->get(route('student.dashboard'))->assertStatus(200);
        $this->assertGreaterThanOrEqual(1, $ad->fresh()->impressions_count);

        // Kliknięcie reklamy zlicza kliknięcie i przekierowuje
        $this->get(route('ads.click', $ad->id))->assertRedirect('/tutors');
        $this->assertEquals(1, $ad->fresh()->clicks_count);
    }

    public function test_tutor_calendar_displays_confirmed_lessons_and_new_order_notifications(): void
    {
        $slotStart = now()->addDays(3)->setTime(17, 0)->format('Y-m-d H:i:s');

        $this->actingAs($this->student)->post(route('bookings.store'), [
            'tutor_id' => $this->tutor->id,
            'subject_id' => $this->subject->id,
            'scheduled_start_at' => $slotStart,
            'duration_minutes' => 60,
            'topic' => 'Trygonometria',
        ]);

        $booking = Booking::firstOrFail();

        // Korepetytor ma powiadomienie o nowym zleceniu i licznik oczekujących rezerwacji
        $this->assertDatabaseHas('notifications', [
            'user_id' => $this->tutor->id,
            'type' => 'booking_new',
        ]);

        $this->actingAs($this->tutor)->post(route('bookings.confirm', $booking->id));

        // Kalendarz korepetytora zawiera zaakceptowaną lekcję
        $this->actingAs($this->tutor)
            ->get(route('tutor.calendar'))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tutor/Calendar')
                ->has('upcomingBookings', 1)
                ->where('upcomingBookings.0.status', 'confirmed')
                ->where('upcomingBookings.0.topic', 'Trygonometria')
            );
    }

    public function test_first_time_message_goes_to_requests_folder_and_promotes_on_accept_or_booking(): void
    {
        // Brak wcześniejszej rozmowy i lekcji -> trafia do folderu "requests"
        $this->actingAs($this->student)->post(route('messages.quick-send'), [
            'recipient_id' => $this->tutor->id,
            'body' => 'Cześć, chciałbym zapytać o wolny termin z matematyki!',
        ])->assertRedirect();

        $conv = Conversation::firstOrFail();
        $this->assertSame(Conversation::FOLDER_REQUESTS, $conv->folder);
        $this->assertFalse($conv->is_accepted);

        // Korepetytor akceptuje prośbę -> trafia do "inbox"
        $this->actingAs($this->tutor)->post(route('messages.accept', $conv->id))->assertRedirect();
        $this->assertSame(Conversation::FOLDER_INBOX, $conv->fresh()->folder);
        $this->assertTrue($conv->fresh()->is_accepted);
    }

    public function test_spam_message_is_automatically_filtered_to_spam_folder(): void
    {
        $this->actingAs($this->student)->post(route('messages.quick-send'), [
            'recipient_id' => $this->tutor->id,
            'body' => 'Wygrałeś darmowe pieniądze w kasyno! Kliknij link https://bit.ly/spam123',
        ])->assertRedirect();

        $conv = Conversation::firstOrFail();
        $this->assertSame(Conversation::FOLDER_SPAM, $conv->folder);
        $this->assertGreaterThanOrEqual(50, $conv->spam_score);
        $this->assertNotNull($conv->spam_reason);

        // Ręczne oznaczenie jako "To nie spam" przenosi do Odebranych
        $this->actingAs($this->tutor)->post(route('messages.not-spam', $conv->id))->assertRedirect();
        $this->assertSame(Conversation::FOLDER_INBOX, $conv->fresh()->folder);
        $this->assertSame(0, $conv->fresh()->spam_score);
    }
}
