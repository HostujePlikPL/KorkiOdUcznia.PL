<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Payment;
use App\Models\Role;
use App\Models\Subject;
use App\Models\TutorProfile;
use App\Models\TutorSubject;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PromotionsPaymentsPersonalizationAndLiveTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $tutor;

    private Subject $subject;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class]);

        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();
        $tutorRole = Role::where('slug', Role::TUTOR)->firstOrFail();

        $this->student = User::factory()->create(['can_learn' => true]);
        $this->student->roles()->attach($studentRole->id);

        $this->tutor = User::factory()->create(['can_teach' => true, 'can_learn' => true]);
        $this->tutor->roles()->attach([$tutorRole->id, $studentRole->id]);

        $tp = TutorProfile::create([
            'user_id' => $this->tutor->id,
            'headline' => 'Korepetytor Matematyki',
            'hourly_rate' => 100.00,
            'is_visible' => true,
            'is_accepting_students' => true,
        ]);

        $this->subject = Subject::where('slug', 'matematyka')->firstOrFail();
        TutorSubject::create([
            'tutor_profile_id' => $tp->id,
            'subject_id' => $this->subject->id,
            'level' => 'szkola_srednia',
            'price_per_hour' => 100.00,
        ]);
    }

    public function test_tutor_can_promote_profile(): void
    {
        $this->actingAs($this->tutor)
            ->post(route('payments.promote'), [
                'plan' => 'boost_14d',
                'payment_method' => 'local_blik_sim',
            ])
            ->assertRedirect();

        $this->assertTrue($this->tutor->tutorProfile->fresh()->is_promoted);
        $this->assertSame('boost_14d', $this->tutor->tutorProfile->fresh()->promotion_plan);
        $this->assertDatabaseHas('payments', [
            'payer_id' => $this->tutor->id,
            'type' => Payment::TYPE_PROMOTION,
            'amount_pln' => 34.00,
        ]);
    }

    public function test_student_can_pay_for_lesson_and_give_zero_fee_tip(): void
    {
        $slotStart = now()->addDays(2)->setTime(17, 0)->format('Y-m-d H:i:s');

        $this->actingAs($this->student)->post(route('bookings.store'), [
            'tutor_id' => $this->tutor->id,
            'subject_id' => $this->subject->id,
            'scheduled_start_at' => $slotStart,
            'duration_minutes' => 60,
            'topic' => 'Całki i pochodne',
        ]);

        $booking = Booking::firstOrFail();
        $this->actingAs($this->tutor)->post(route('bookings.confirm', $booking->id));

        // Opłata lekcji (100 zł) + napiwek przy płatności (15 zł)
        $this->actingAs($this->student)->post(route('payments.lesson', $booking->id), [
            'payment_method' => 'local_blik_sim',
            'tip_amount' => 15,
            'tip_note' => 'Super przygotowanie!',
        ])->assertRedirect();

        $booking->refresh();
        $this->assertSame('paid', $booking->payment_status);
        $this->assertEquals(15.00, (float) $booking->tip_amount);

        // Napiwek ma 0% prowizji platformy
        $this->assertDatabaseHas('payments', [
            'booking_id' => $booking->id,
            'type' => Payment::TYPE_TIP,
            'amount_pln' => 15.00,
            'platform_fee_pln' => 0.00,
            'net_amount_pln' => 15.00,
        ]);

        // Dodatkowy samodzielny napiwek
        $this->actingAs($this->student)->post(route('payments.tip', $booking->id), [
            'amount_pln' => 25,
            'payment_method' => 'local_card_sim',
            'note' => 'Jeszcze raz dzięki!',
        ])->assertRedirect();

        $this->assertEquals(40.00, (float) $booking->fresh()->tip_amount);
    }

    public function test_profile_personalization_saves_socials_and_rejects_xss_urls(): void
    {
        // Odrzuca niebezpieczny link javascript:
        $this->actingAs($this->tutor)->put(route('account.profile.update'), [
            'name' => $this->tutor->name,
            'instagram_url' => 'javascript:alert(1)',
            'profile_visibility' => 'public',
            'can_learn' => true,
            'can_teach' => true,
        ])->assertSessionHasErrors('instagram_url');

        // Zapisuje poprawne dane personalizacji
        $this->actingAs($this->tutor)->put(route('account.profile.update'), [
            'name' => $this->tutor->name,
            'tagline' => 'Matematyka bez tajemnic',
            'bio' => 'Opis rozszerzony mojego profilu.',
            'instagram_url' => 'https://instagram.com/korepetytor_matmy',
            'youtube_url' => 'https://youtube.com/@matma',
            'discord_handle' => 'matma#1234',
            'interests' => ['Matura 2027', 'Geometria'],
            'accent_color' => '#7C3AED',
            'profile_visibility' => 'public',
            'can_learn' => true,
            'can_teach' => true,
        ])->assertRedirect();

        $profile = $this->tutor->profile()->firstOrFail();
        $this->assertSame('Matematyka bez tajemnic', $profile->tagline);
        $this->assertSame('https://instagram.com/korepetytor_matmy', $profile->instagram_url);
        $this->assertSame(['Matura 2027', 'Geometria'], $profile->interests);
        $this->assertSame('#7C3AED', $profile->accent_color);
    }

    public function test_live_notifications_and_chat_typing_and_read_receipts(): void
    {
        $this->actingAs($this->student)->post(route('messages.quick-send'), [
            'recipient_id' => $this->tutor->id,
            'body' => 'Hej, piszę na żywo!',
        ]);

        $conv = Conversation::firstOrFail();

        // Student sygnalizuje pisanie
        $this->actingAs($this->student)->postJson(route('messages.typing', $conv->id))->assertOk();

        // Korepetytor pobiera live wiadomości -> widzi other_typing = true i oznacza wiadomość jako przeczytaną
        $this->actingAs($this->tutor)
            ->getJson(route('messages.live', $conv->id))
            ->assertOk()
            ->assertJsonPath('other_typing', true);

        $this->assertNotNull($conv->messages()->first()->read_at);

        // Endpoint live powiadomień zwraca strukturę JSON
        $this->actingAs($this->tutor)
            ->getJson(route('notifications.live'))
            ->assertOk()
            ->assertJsonStructure([
                'unread_notifications_count',
                'recent_notifications',
                'unread_messages_count',
                'pending_tutor_bookings_count',
                'message_requests_count',
            ]);
    }
}
