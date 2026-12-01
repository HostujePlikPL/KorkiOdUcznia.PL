<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\Role;
use App\Models\Subject;
use App\Models\TutorProfile;
use App\Models\TutorSubject;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class StripeConnectPayoutTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $tutor;

    private TutorProfile $tutorProfile;

    private Subject $subject;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class]);

        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();
        $tutorRole = Role::where('slug', Role::TUTOR)->firstOrFail();

        $this->student = User::factory()->create(['can_learn' => true]);
        $this->student->roles()->attach($studentRole->id);

        $this->tutor = User::factory()->create([
            'name' => 'Jan Kowalski',
            'can_teach' => true,
            'can_learn' => true,
        ]);
        $this->tutor->roles()->attach([$tutorRole->id, $studentRole->id]);

        $this->tutorProfile = TutorProfile::create([
            'user_id' => $this->tutor->id,
            'headline' => 'Korepetytor Matematyki',
            'hourly_rate' => 100.00,
            'is_visible' => true,
            'is_accepting_students' => true,
        ]);

        $this->subject = Subject::firstOrFail();
        TutorSubject::create([
            'tutor_profile_id' => $this->tutorProfile->id,
            'subject_id' => $this->subject->id,
            'level' => 'matura_rozszerzona',
            'price_per_hour' => 100.00,
        ]);
    }

    public function test_tutor_can_connect_and_disconnect_iban_without_stripe_keys(): void
    {
        config(['services.stripe.secret' => null]);

        $this->actingAs($this->tutor)
            ->post(route('tutor.payouts.connect'), [
                'iban' => 'PL61 1090 1014 0000 0712 1981 2874',
                'bank_name' => 'mBank',
            ])
            ->assertRedirect();

        $this->tutorProfile->refresh();
        $this->assertTrue($this->tutorProfile->stripe_payouts_enabled);
        $this->assertSame('2874', $this->tutorProfile->stripe_bank_last4);
        $this->assertSame('mBank', $this->tutorProfile->stripe_bank_name);

        $this->actingAs($this->tutor)
            ->post(route('tutor.payouts.disconnect'))
            ->assertRedirect();

        $this->tutorProfile->refresh();
        $this->assertNull($this->tutorProfile->stripe_account_id);
        $this->assertFalse($this->tutorProfile->stripe_payouts_enabled);
    }

    public function test_stripe_connect_express_onboarding_and_return_syncs_individual_bank_account(): void
    {
        config(['services.stripe.secret' => 'sk_test_fake_123']);

        Http::fake([
            'https://api.stripe.com/v1/accounts' => Http::response([
                'id' => 'acct_test_express_99',
                'type' => 'express',
                'business_type' => 'individual',
            ], 200),
            'https://api.stripe.com/v1/account_links' => Http::response([
                'url' => 'https://connect.stripe.com/express/onboarding/test_link',
            ], 200),
            'https://api.stripe.com/v1/accounts/acct_test_express_99' => Http::response([
                'id' => 'acct_test_express_99',
                'details_submitted' => true,
                'charges_enabled' => true,
                'payouts_enabled' => true,
                'external_accounts' => [
                    'data' => [
                        ['last4' => '4321', 'bank_name' => 'PKO Bank Polski'],
                    ],
                ],
            ], 200),
        ]);

        $response = $this->actingAs($this->tutor)
            ->withHeader('X-Inertia', 'true')
            ->post(route('tutor.payouts.connect'));

        $response->assertStatus(409);
        $response->assertHeader('X-Inertia-Location', 'https://connect.stripe.com/express/onboarding/test_link');

        $this->tutorProfile->refresh();
        $this->assertSame('acct_test_express_99', $this->tutorProfile->stripe_account_id);

        $this->flushHeaders();

        $this->actingAs($this->tutor)
            ->get(route('tutor.payouts.return'))
            ->assertRedirect(route('tutor.earnings'));

        $this->tutorProfile->refresh();
        $this->assertTrue($this->tutorProfile->stripe_payouts_enabled);
        $this->assertSame('4321', $this->tutorProfile->stripe_bank_last4);
        $this->assertSame('PKO Bank Polski', $this->tutorProfile->stripe_bank_name);
    }

    public function test_stripe_checkout_lesson_split_payment_and_webhook_fulfillment(): void
    {
        config([
            'services.stripe.secret' => 'sk_test_fake_123',
            'services.stripe.webhook_secret' => 'whsec_test_secret',
        ]);

        $this->tutorProfile->update([
            'stripe_account_id' => 'acct_tutor_live_01',
            'stripe_details_submitted' => true,
            'stripe_charges_enabled' => true,
            'stripe_payouts_enabled' => true,
            'stripe_bank_last4' => '7777',
            'stripe_connected_at' => now(),
        ]);

        $this->actingAs($this->student)->post(route('bookings.store'), [
            'tutor_id' => $this->tutor->id,
            'subject_id' => $this->subject->id,
            'scheduled_start_at' => now()->addDays(2)->setTime(16, 0)->format('Y-m-d H:i:s'),
            'duration_minutes' => 60,
            'topic' => 'Funkcja kwadratowa',
        ]);

        $booking = Booking::firstOrFail();
        $this->actingAs($this->tutor)->post(route('bookings.confirm', $booking->id));

        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions' => Http::response([
                'id' => 'cs_test_session_123',
                'url' => 'https://checkout.stripe.com/c/pay/cs_test_session_123',
            ], 200),
        ]);

        $payResponse = $this->actingAs($this->student)
            ->withHeader('X-Inertia', 'true')
            ->post(route('payments.lesson', $booking->id), [
                'payment_method' => 'stripe_checkout',
                'tip_amount' => 20,
                'tip_note' => 'Dzięki!',
            ]);

        $payResponse->assertStatus(409);
        $payResponse->assertHeader('X-Inertia-Location', 'https://checkout.stripe.com/c/pay/cs_test_session_123');

        Http::assertSent(function ($request) {
            $data = $request->data();

            return ($data['payment_intent_data']['transfer_data']['destination'] ?? null) === 'acct_tutor_live_01'
                && (int) ($data['payment_intent_data']['application_fee_amount'] ?? -1) === 1200;
        });

        $this->assertDatabaseHas('payments', [
            'stripe_checkout_session_id' => 'cs_test_session_123',
            'type' => Payment::TYPE_LESSON,
            'status' => Payment::STATUS_PENDING,
        ]);

        // Odrzucenie niepodpisanego webhooka
        $eventPayload = json_encode([
            'type' => 'checkout.session.completed',
            'data' => [
                'object' => [
                    'id' => 'cs_test_session_123',
                    'payment_status' => 'paid',
                    'payment_intent' => 'pi_test_999',
                    'metadata' => ['kind' => 'lesson'],
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $this->postJson(route('stripe.webhook'), json_decode($eventPayload, true))
            ->assertStatus(400);

        $ts = (string) time();
        $sig = hash_hmac('sha256', "{$ts}.{$eventPayload}", 'whsec_test_secret');

        $this->call('POST', route('stripe.webhook'), [], [], [], [
            'HTTP_STRIPE_SIGNATURE' => "t={$ts},v1={$sig}",
            'CONTENT_TYPE' => 'application/json',
        ], $eventPayload)->assertOk();

        $booking->refresh();
        $this->assertSame('paid', $booking->payment_status);
        $this->assertEquals(20.00, (float) $booking->tip_amount);

        $this->assertDatabaseHas('payments', [
            'stripe_checkout_session_id' => 'cs_test_session_123',
            'type' => Payment::TYPE_LESSON,
            'status' => Payment::STATUS_PAID,
            'stripe_payment_intent_id' => 'pi_test_999',
        ]);
        $this->assertDatabaseHas('payments', [
            'stripe_checkout_session_id' => 'cs_test_session_123',
            'type' => Payment::TYPE_TIP,
            'status' => Payment::STATUS_PAID,
            'platform_fee_pln' => 0.00,
        ]);
    }
}
