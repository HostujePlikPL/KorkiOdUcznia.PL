<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\PlatformSetting;
use App\Models\TutorProfile;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use App\Services\StripeConnectService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class PaymentController extends Controller
{
    public const PROMOTION_PLANS = [
        'boost_7d' => ['days' => 7, 'price' => 19.00, 'label' => 'Pakiet 7 dni'],
        'boost_14d' => ['days' => 14, 'price' => 34.00, 'label' => 'Pakiet 14 dni'],
        'boost_30d' => ['days' => 30, 'price' => 59.00, 'label' => 'Pakiet 30 dni'],
    ];

    public function payLesson(Request $request, Booking $booking, StripeConnectService $stripe): Response|RedirectResponse
    {
        $user = $request->user();
        abort_unless($booking->student_id === $user->id, 403);

        if ($booking->status === Booking::STATUS_CANCELLED) {
            return back()->with('error', 'Nie można opłacić anulowanej lekcji.');
        }

        if ($booking->payment_status === 'paid') {
            return back()->with('info', 'Ta lekcja została już opłacona.');
        }

        $validated = $request->validate([
            'payment_method' => ['required', 'in:stripe_checkout,local_blik_sim,local_card_sim,wallet_sim'],
            'tip_amount' => ['nullable', 'numeric', 'min:0', 'max:500'],
            'tip_note' => ['nullable', 'string', 'max:250'],
        ]);

        $tipAmount = round((float) ($validated['tip_amount'] ?? 0), 2);
        $commissionPct = (float) PlatformSetting::getValue('platform_commission_percent', 12);
        $lessonAmount = (float) $booking->total_price_snapshot;
        $fee = round($lessonAmount * ($commissionPct / 100), 2);
        $net = round($lessonAmount - $fee, 2);

        if ($validated['payment_method'] === 'stripe_checkout') {
            if (! $stripe->isConfigured()) {
                return back()->with('error', 'Płatności Stripe nie są jeszcze aktywne (brak klucza STRIPE_SECRET w .env).');
            }

            return $this->redirectToStripeForLesson($request, $booking, $user, $stripe, $lessonAmount, $fee, $net, $tipAmount, $validated['tip_note'] ?? null);
        }

        DB::transaction(function () use ($booking, $user, $validated, $tipAmount, $lessonAmount, $fee, $net) {
            Payment::create([
                'payment_code' => 'PAY-'.strtoupper(Str::random(8)),
                'booking_id' => $booking->id,
                'payer_id' => $user->id,
                'recipient_id' => $booking->tutor_id,
                'type' => Payment::TYPE_LESSON,
                'amount_pln' => $lessonAmount,
                'platform_fee_pln' => $fee,
                'net_amount_pln' => $net,
                'payment_method' => $validated['payment_method'],
                'status' => Payment::STATUS_PAID,
                'note' => "Opłata za lekcję {$booking->booking_code}",
                'paid_at' => now(),
            ]);

            if ($tipAmount > 0) {
                Payment::create([
                    'payment_code' => 'TIP-'.strtoupper(Str::random(8)),
                    'booking_id' => $booking->id,
                    'payer_id' => $user->id,
                    'recipient_id' => $booking->tutor_id,
                    'type' => Payment::TYPE_TIP,
                    'amount_pln' => $tipAmount,
                    'platform_fee_pln' => 0.00,
                    'net_amount_pln' => $tipAmount,
                    'payment_method' => $validated['payment_method'],
                    'status' => Payment::STATUS_PAID,
                    'note' => $validated['tip_note'] ?? "Napiwek do lekcji {$booking->booking_code}",
                    'paid_at' => now(),
                ]);
            }

            $booking->update([
                'payment_status' => 'paid',
                'paid_at' => now(),
                'tip_amount' => round((float) $booking->tip_amount + $tipAmount, 2),
            ]);
        });

        ActivityLogger::logUser($user, 'payment.lesson_paid', "Opłacono lekcję {$booking->booking_code}".($tipAmount > 0 ? " wraz z napiwkiem {$tipAmount} zł." : '.'), [], $request);

        NotificationService::send(
            $booking->tutor_id,
            'payment_received',
            $tipAmount > 0 ? 'Otrzymałeś płatność i napiwek!' : 'Lekcja została opłacona!',
            "{$user->name} opłacił(a) lekcję {$booking->booking_code}".($tipAmount > 0 ? " + napiwek {$tipAmount} zł!" : '.'),
            route('tutor.earnings')
        );

        return back()->with('success', 'Płatność została zarejestrowana pomyślnie!');
    }

    public function sendTip(Request $request, Booking $booking, StripeConnectService $stripe): Response|RedirectResponse
    {
        $user = $request->user();
        abort_unless($booking->student_id === $user->id, 403);

        if (! in_array($booking->status, [Booking::STATUS_CONFIRMED, Booking::STATUS_COMPLETED], true)) {
            return back()->with('error', 'Napiwek można przekazać tylko za potwierdzoną lub zakończoną lekcję.');
        }

        $validated = $request->validate([
            'amount_pln' => ['required', 'numeric', 'min:2', 'max:500'],
            'payment_method' => ['required', 'in:stripe_checkout,local_blik_sim,local_card_sim,wallet_sim'],
            'note' => ['nullable', 'string', 'max:250'],
        ]);

        $amount = round((float) $validated['amount_pln'], 2);

        if ($validated['payment_method'] === 'stripe_checkout') {
            if (! $stripe->isConfigured()) {
                return back()->with('error', 'Płatności Stripe nie są jeszcze aktywne (brak klucza STRIPE_SECRET w .env).');
            }

            return $this->redirectToStripeForTip($booking, $user, $stripe, $amount, $validated['note'] ?? null);
        }

        DB::transaction(function () use ($booking, $user, $validated, $amount) {
            Payment::create([
                'payment_code' => 'TIP-'.strtoupper(Str::random(8)),
                'booking_id' => $booking->id,
                'payer_id' => $user->id,
                'recipient_id' => $booking->tutor_id,
                'type' => Payment::TYPE_TIP,
                'amount_pln' => $amount,
                'platform_fee_pln' => 0.00,
                'net_amount_pln' => $amount,
                'payment_method' => $validated['payment_method'],
                'status' => Payment::STATUS_PAID,
                'note' => $validated['note'] ?? "Napiwek za lekcję {$booking->booking_code}",
                'paid_at' => now(),
            ]);

            $booking->update([
                'tip_amount' => round((float) $booking->tip_amount + $amount, 2),
            ]);
        });

        NotificationService::send(
            $booking->tutor_id,
            'tip_received',
            "Otrzymałeś napiwek {$amount} zł!",
            "{$user->name} przekazał(a) Ci napiwek za lekcję {$booking->booking_code}".(! empty($validated['note']) ? ": „{$validated['note']}”" : '.'),
            route('tutor.earnings')
        );

        return back()->with('success', "Dziękujemy! Napiwek {$amount} zł został przekazany korepetytorowi.");
    }

    public function promoteProfile(Request $request, StripeConnectService $stripe): Response|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->can_teach, 403);

        $validated = $request->validate([
            'plan' => ['required', 'in:boost_7d,boost_14d,boost_30d'],
            'payment_method' => ['required', 'in:stripe_checkout,local_blik_sim,local_card_sim,wallet_sim'],
        ]);

        $planSpec = self::PROMOTION_PLANS[$validated['plan']];

        if ($validated['payment_method'] === 'stripe_checkout') {
            if (! $stripe->isConfigured()) {
                return back()->with('error', 'Płatności Stripe nie są jeszcze aktywne (brak klucza STRIPE_SECRET w .env).');
            }

            return $this->redirectToStripeForPromotion($user, $stripe, $validated['plan'], $planSpec);
        }

        $until = DB::transaction(function () use ($user, $validated, $planSpec) {
            $profile = TutorProfile::firstOrCreate(
                ['user_id' => $user->id],
                ['headline' => 'Uczeń-korepetytor na KorkiOdUcznia.pl', 'hourly_rate' => 50.00]
            );

            $baseDate = ($profile->isActivelyPromoted() && $profile->promoted_until)
                ? $profile->promoted_until->copy()
                : now();
            $until = $baseDate->addDays($planSpec['days']);

            Payment::create([
                'payment_code' => 'PRM-'.strtoupper(Str::random(8)),
                'payer_id' => $user->id,
                'recipient_id' => null,
                'type' => Payment::TYPE_PROMOTION,
                'amount_pln' => $planSpec['price'],
                'platform_fee_pln' => $planSpec['price'],
                'net_amount_pln' => 0.00,
                'payment_method' => $validated['payment_method'],
                'status' => Payment::STATUS_PAID,
                'note' => "Promowanie profilu korepetytora: {$planSpec['label']}",
                'paid_at' => now(),
            ]);

            $profile->update([
                'is_promoted' => true,
                'promotion_plan' => $validated['plan'],
                'promoted_until' => $until,
            ]);

            return $until;
        });

        ActivityLogger::logUser($user, 'tutor.promoted', "Aktywowano promowanie profilu ({$planSpec['label']}) do {$until->format('d.m.Y')}.", [], $request);

        return back()->with('success', "Twój profil jest teraz promowany aż do {$until->format('d.m.Y')}!");
    }

    public function stripeSuccess(Request $request, StripeConnectService $stripe): RedirectResponse
    {
        $sessionId = (string) $request->query('session_id', '');
        if ($sessionId === '' || ! $stripe->isConfigured()) {
            return redirect()->route('student.lessons')->with('info', 'Weryfikacja płatności zakończona.');
        }

        try {
            $session = $stripe->retrieveCheckoutSession($sessionId);
            if (($session['payment_status'] ?? '') === 'paid') {
                $targetRoute = self::fulfillCheckoutSession($session);

                return redirect()->route($targetRoute)->with('success', 'Płatność Stripe została zaksięgowana!');
            }
        } catch (Throwable $e) {
            return redirect()->route('student.lessons')->with('error', $e->getMessage());
        }

        return redirect()->route('student.lessons')->with('info', 'Płatność jest w trakcie potwierdzania przez Stripe.');
    }

    public function stripeCancel(Request $request): RedirectResponse
    {
        $target = $request->user()?->can_teach && $request->query('kind') === 'promotion'
            ? 'tutor.profile.edit'
            : 'student.lessons';

        return redirect()->route($target)->with('info', 'Płatność Stripe została anulowana.');
    }

    /**
     * Idempotentnie finalizuje opłaconą sesję Stripe Checkout (wywoływane zarówno z return URL, jak i z webhooka).
     *
     * @param  array<string, mixed>  $session
     */
    public static function fulfillCheckoutSession(array $session): string
    {
        $sessionId = (string) ($session['id'] ?? '');
        if ($sessionId === '') {
            return 'student.lessons';
        }

        $paymentIntent = $session['payment_intent'] ?? null;
        $paymentIntentId = is_array($paymentIntent) ? ($paymentIntent['id'] ?? null) : (is_string($paymentIntent) ? $paymentIntent : null);
        $transferId = is_array($paymentIntent) ? ($paymentIntent['latest_charge']['transfer'] ?? null) : null;
        $meta = is_array($session['metadata'] ?? null) ? $session['metadata'] : [];
        $kind = (string) ($meta['kind'] ?? 'lesson');

        DB::transaction(function () use ($sessionId, $paymentIntentId, $transferId, $meta, $kind) {
            $pendingPayments = Payment::where('stripe_checkout_session_id', $sessionId)
                ->lockForUpdate()
                ->get();

            if ($pendingPayments->isEmpty() || $pendingPayments->every(fn (Payment $p) => $p->status === Payment::STATUS_PAID)) {
                return;
            }

            foreach ($pendingPayments as $payment) {
                if ($payment->status === Payment::STATUS_PAID) {
                    continue;
                }

                $payment->update([
                    'status' => Payment::STATUS_PAID,
                    'stripe_payment_intent_id' => $paymentIntentId,
                    'stripe_transfer_id' => $transferId,
                    'paid_at' => now(),
                ]);
            }

            $lessonPayment = $pendingPayments->firstWhere('type', Payment::TYPE_LESSON);
            $tipPayment = $pendingPayments->firstWhere('type', Payment::TYPE_TIP);
            $promoPayment = $pendingPayments->firstWhere('type', Payment::TYPE_PROMOTION);

            if ($lessonPayment && $lessonPayment->booking_id) {
                $booking = Booking::find($lessonPayment->booking_id);
                if ($booking) {
                    $tipDelta = $tipPayment ? (float) $tipPayment->amount_pln : 0.0;
                    $booking->update([
                        'payment_status' => 'paid',
                        'paid_at' => $booking->paid_at ?? now(),
                        'tip_amount' => round((float) $booking->tip_amount + $tipDelta, 2),
                    ]);

                    NotificationService::send(
                        $booking->tutor_id,
                        'payment_received',
                        $tipDelta > 0 ? 'Wpłynęła płatność Stripe z napiwkiem!' : 'Lekcja opłacona przez Stripe!',
                        "Płatność za lekcję {$booking->booking_code} została zaksięgowana".($tipDelta > 0 ? " (+ napiwek {$tipDelta} zł)." : '.'),
                        route('tutor.earnings')
                    );
                }
            } elseif ($tipPayment && $tipPayment->booking_id) {
                $booking = Booking::find($tipPayment->booking_id);
                if ($booking) {
                    $tipAmount = (float) $tipPayment->amount_pln;
                    $booking->update([
                        'tip_amount' => round((float) $booking->tip_amount + $tipAmount, 2),
                    ]);

                    NotificationService::send(
                        $booking->tutor_id,
                        'tip_received',
                        "Otrzymałeś napiwek {$tipAmount} zł!",
                        "Uczeń przekazał(a) Ci napiwek przez Stripe za lekcję {$booking->booking_code}.",
                        route('tutor.earnings')
                    );
                }
            } elseif ($promoPayment && $kind === 'promotion') {
                $planKey = (string) ($meta['plan'] ?? 'boost_7d');
                $planSpec = self::PROMOTION_PLANS[$planKey] ?? self::PROMOTION_PLANS['boost_7d'];
                $profile = TutorProfile::firstOrCreate(
                    ['user_id' => $promoPayment->payer_id],
                    ['headline' => 'Uczeń-korepetytor na KorkiOdUcznia.pl', 'hourly_rate' => 50.00]
                );

                $baseDate = ($profile->isActivelyPromoted() && $profile->promoted_until)
                    ? $profile->promoted_until->copy()
                    : now();
                $until = $baseDate->addDays($planSpec['days']);

                $profile->update([
                    'is_promoted' => true,
                    'promotion_plan' => $planKey,
                    'promoted_until' => $until,
                ]);
            }
        });

        return $kind === 'promotion' ? 'tutor.profile.edit' : 'student.lessons';
    }

    private function redirectToStripeForLesson(
        Request $request,
        Booking $booking,
        User $user,
        StripeConnectService $stripe,
        float $lessonAmount,
        float $fee,
        float $net,
        float $tipAmount,
        ?string $tipNote
    ): Response|RedirectResponse {
        $tutorProfile = TutorProfile::where('user_id', $booking->tutor_id)->first();
        $lineItems = [
            [
                'price_data' => [
                    'currency' => 'pln',
                    'unit_amount' => (int) round($lessonAmount * 100),
                    'product_data' => [
                        'name' => "Lekcja {$booking->booking_code} — {$booking->subject->name}",
                    ],
                ],
                'quantity' => 1,
            ],
        ];

        if ($tipAmount > 0) {
            $lineItems[] = [
                'price_data' => [
                    'currency' => 'pln',
                    'unit_amount' => (int) round($tipAmount * 100),
                    'product_data' => [
                        'name' => "Napiwek dla korepetytora ({$booking->booking_code})",
                    ],
                ],
                'quantity' => 1,
            ];
        }

        $params = [
            'mode' => 'payment',
            'payment_method_types' => ['card', 'blik', 'p24'],
            'customer_email' => $user->email,
            'line_items' => $lineItems,
            'success_url' => route('payments.stripe.success').'?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => route('payments.stripe.cancel', ['kind' => 'lesson']),
            'metadata' => [
                'kind' => 'lesson',
                'booking_id' => (string) $booking->id,
                'payer_id' => (string) $user->id,
            ],
        ];

        if ($tutorProfile && $tutorProfile->hasActivePayoutAccount()) {
            $params['payment_intent_data'] = [
                'application_fee_amount' => (int) round($fee * 100),
                'transfer_data' => [
                    'destination' => $tutorProfile->stripe_account_id,
                ],
                'transfer_group' => $booking->booking_code,
            ];
        }

        try {
            $session = $stripe->createCheckoutSession($params);
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        DB::transaction(function () use ($booking, $user, $lessonAmount, $fee, $net, $tipAmount, $tipNote, $session) {
            Payment::create([
                'payment_code' => 'PAY-'.strtoupper(Str::random(8)),
                'booking_id' => $booking->id,
                'payer_id' => $user->id,
                'recipient_id' => $booking->tutor_id,
                'type' => Payment::TYPE_LESSON,
                'amount_pln' => $lessonAmount,
                'platform_fee_pln' => $fee,
                'net_amount_pln' => $net,
                'payment_method' => 'stripe_checkout',
                'stripe_checkout_session_id' => $session['id'],
                'status' => Payment::STATUS_PENDING,
                'note' => "Opłata Stripe za lekcję {$booking->booking_code}",
            ]);

            if ($tipAmount > 0) {
                Payment::create([
                    'payment_code' => 'TIP-'.strtoupper(Str::random(8)),
                    'booking_id' => $booking->id,
                    'payer_id' => $user->id,
                    'recipient_id' => $booking->tutor_id,
                    'type' => Payment::TYPE_TIP,
                    'amount_pln' => $tipAmount,
                    'platform_fee_pln' => 0.00,
                    'net_amount_pln' => $tipAmount,
                    'payment_method' => 'stripe_checkout',
                    'stripe_checkout_session_id' => $session['id'],
                    'status' => Payment::STATUS_PENDING,
                    'note' => $tipNote ?? "Napiwek do lekcji {$booking->booking_code}",
                ]);
            }
        });

        ActivityLogger::logUser($user, 'payment.stripe_initiated', "Rozpoczęto płatność Stripe za lekcję {$booking->booking_code}.", [], $request);

        return Inertia::location((string) $session['url']);
    }

    private function redirectToStripeForTip(
        Booking $booking,
        User $user,
        StripeConnectService $stripe,
        float $amount,
        ?string $note
    ): Response|RedirectResponse {
        $tutorProfile = TutorProfile::where('user_id', $booking->tutor_id)->first();
        $params = [
            'mode' => 'payment',
            'payment_method_types' => ['card', 'blik', 'p24'],
            'customer_email' => $user->email,
            'line_items' => [
                [
                    'price_data' => [
                        'currency' => 'pln',
                        'unit_amount' => (int) round($amount * 100),
                        'product_data' => [
                            'name' => "Napiwek dla korepetytora — {$booking->booking_code}",
                        ],
                    ],
                    'quantity' => 1,
                ],
            ],
            'success_url' => route('payments.stripe.success').'?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => route('payments.stripe.cancel', ['kind' => 'tip']),
            'metadata' => [
                'kind' => 'tip',
                'booking_id' => (string) $booking->id,
                'payer_id' => (string) $user->id,
            ],
        ];

        if ($tutorProfile && $tutorProfile->hasActivePayoutAccount()) {
            $params['payment_intent_data'] = [
                'application_fee_amount' => 0,
                'transfer_data' => [
                    'destination' => $tutorProfile->stripe_account_id,
                ],
                'transfer_group' => $booking->booking_code,
            ];
        }

        try {
            $session = $stripe->createCheckoutSession($params);
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        Payment::create([
            'payment_code' => 'TIP-'.strtoupper(Str::random(8)),
            'booking_id' => $booking->id,
            'payer_id' => $user->id,
            'recipient_id' => $booking->tutor_id,
            'type' => Payment::TYPE_TIP,
            'amount_pln' => $amount,
            'platform_fee_pln' => 0.00,
            'net_amount_pln' => $amount,
            'payment_method' => 'stripe_checkout',
            'stripe_checkout_session_id' => $session['id'],
            'status' => Payment::STATUS_PENDING,
            'note' => $note ?? "Napiwek za lekcję {$booking->booking_code}",
        ]);

        return Inertia::location((string) $session['url']);
    }

    /**
     * @param  array{days:int, price:float, label:string}  $planSpec
     */
    private function redirectToStripeForPromotion(
        User $user,
        StripeConnectService $stripe,
        string $planKey,
        array $planSpec
    ): Response|RedirectResponse {
        try {
            $session = $stripe->createCheckoutSession([
                'mode' => 'payment',
                'payment_method_types' => ['card', 'blik', 'p24'],
                'customer_email' => $user->email,
                'line_items' => [
                    [
                        'price_data' => [
                            'currency' => 'pln',
                            'unit_amount' => (int) round($planSpec['price'] * 100),
                            'product_data' => [
                                'name' => "Promowanie profilu korepetytora: {$planSpec['label']}",
                            ],
                        ],
                        'quantity' => 1,
                    ],
                ],
                'success_url' => route('payments.stripe.success').'?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => route('payments.stripe.cancel', ['kind' => 'promotion']),
                'metadata' => [
                    'kind' => 'promotion',
                    'plan' => $planKey,
                    'payer_id' => (string) $user->id,
                ],
            ]);
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        Payment::create([
            'payment_code' => 'PRM-'.strtoupper(Str::random(8)),
            'payer_id' => $user->id,
            'recipient_id' => null,
            'type' => Payment::TYPE_PROMOTION,
            'amount_pln' => $planSpec['price'],
            'platform_fee_pln' => $planSpec['price'],
            'net_amount_pln' => 0.00,
            'payment_method' => 'stripe_checkout',
            'stripe_checkout_session_id' => $session['id'],
            'status' => Payment::STATUS_PENDING,
            'note' => "Promowanie profilu korepetytora: {$planSpec['label']}",
        ]);

        return Inertia::location((string) $session['url']);
    }
}
