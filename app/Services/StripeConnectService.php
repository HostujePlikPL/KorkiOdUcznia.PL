<?php

namespace App\Services;

use App\Models\TutorProfile;
use App\Models\User;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class StripeConnectService
{
    private const API_BASE = 'https://api.stripe.com/v1';

    public function isConfigured(): bool
    {
        return filled(config('services.stripe.secret'));
    }

    /**
     * Tworzy lub zwraca istniejące konto Stripe Connect Express dla osoby prywatnej (bez firmy).
     *
     * @return array<string, mixed>
     */
    public function createOrReuseExpressAccount(TutorProfile $profile, User $user): array
    {
        if (filled($profile->stripe_account_id)) {
            return $this->retrieveAccount($profile->stripe_account_id);
        }

        $nameParts = preg_split('/\s+/', trim($user->name), 2) ?: [$user->name];
        $firstName = $nameParts[0] ?? $user->name;
        $lastName = $nameParts[1] ?? null;

        $payload = [
            'type' => 'express',
            'country' => 'PL',
            'email' => $user->email,
            'business_type' => 'individual',
            'capabilities' => [
                'card_payments' => ['requested' => 'true'],
                'transfers' => ['requested' => 'true'],
            ],
            'business_profile' => [
                'mcc' => '8299',
                'product_description' => 'Korepetycje indywidualne na platformie KorkiOdUcznia.pl',
            ],
            'individual' => array_filter([
                'first_name' => $firstName,
                'last_name' => $lastName,
                'email' => $user->email,
            ]),
            'metadata' => [
                'user_id' => (string) $user->id,
                'tutor_profile_id' => (string) $profile->id,
            ],
        ];

        $response = $this->post('/accounts', $payload);
        $account = $this->decodeOrThrow($response, 'Nie udało się utworzyć konta wypłat Stripe.');

        $profile->update([
            'stripe_account_id' => $account['id'],
        ]);

        return $account;
    }

    /**
     * Generuje link do hostowanego formularza Stripe (podpięcie numeru IBAN i weryfikacja tożsamości).
     */
    public function createAccountOnboardingLink(string $accountId, string $refreshUrl, string $returnUrl): string
    {
        $response = $this->post('/account_links', [
            'account' => $accountId,
            'refresh_url' => $refreshUrl,
            'return_url' => $returnUrl,
            'type' => 'account_onboarding',
        ]);

        $data = $this->decodeOrThrow($response, 'Nie udało się wygenerować linku do podpięcia konta bankowego.');

        return (string) $data['url'];
    }

    /**
     * Generuje jednorazowy link do panelu Express (zarządzanie kontem bankowym i historią wypłat).
     */
    public function createExpressDashboardLink(string $accountId): string
    {
        $response = $this->post("/accounts/{$accountId}/login_links", []);
        $data = $this->decodeOrThrow($response, 'Nie udało się otworzyć panelu konta wypłat Stripe.');

        return (string) $data['url'];
    }

    /**
     * Pobiera aktualny status konta Express ze Stripe.
     *
     * @return array<string, mixed>
     */
    public function retrieveAccount(string $accountId): array
    {
        $response = $this->get("/accounts/{$accountId}");

        return $this->decodeOrThrow($response, 'Nie udało się pobrać statusu konta Stripe.');
    }

    /**
     * Synchronizuje status weryfikacji oraz dane podpiętego konta bankowego (last4 / nazwa banku).
     */
    public function syncAccountStatus(TutorProfile $profile): TutorProfile
    {
        if (! filled($profile->stripe_account_id)) {
            return $profile;
        }

        $account = $this->retrieveAccount($profile->stripe_account_id);

        return $this->applyAccountPayload($profile, $account);
    }

    /**
     * Aktualizuje model TutorProfile na podstawie payloadu konta ze Stripe lub webhooka account.updated.
     *
     * @param  array<string, mixed>  $account
     */
    public function applyAccountPayload(TutorProfile $profile, array $account): TutorProfile
    {
        $external = $account['external_accounts']['data'][0] ?? null;
        $payoutsEnabled = (bool) ($account['payouts_enabled'] ?? false);

        $profile->update([
            'stripe_details_submitted' => (bool) ($account['details_submitted'] ?? false),
            'stripe_charges_enabled' => (bool) ($account['charges_enabled'] ?? false),
            'stripe_payouts_enabled' => $payoutsEnabled,
            'stripe_bank_last4' => $external['last4'] ?? $profile->stripe_bank_last4,
            'stripe_bank_name' => $external['bank_name'] ?? $profile->stripe_bank_name,
            'stripe_connected_at' => $payoutsEnabled && ! $profile->stripe_connected_at ? now() : $profile->stripe_connected_at,
        ]);

        return $profile->fresh();
    }

    /**
     * Tworzy sesję Stripe Checkout (BLIK / Karta / Przelewy24) z opcjonalnym podziałem wypłaty (Split Payment).
     *
     * @param  array<string, mixed>  $params
     * @return array<string, mixed>
     */
    public function createCheckoutSession(array $params): array
    {
        $response = $this->post('/checkout/sessions', $params);

        return $this->decodeOrThrow($response, 'Nie udało się utworzyć płatności Stripe Checkout.');
    }

    /**
     * Pobiera szczegóły sesji Stripe Checkout po powrocie z płatności.
     *
     * @return array<string, mixed>
     */
    public function retrieveCheckoutSession(string $sessionId): array
    {
        $response = $this->get("/checkout/sessions/{$sessionId}", [
            'expand' => ['payment_intent'],
        ]);

        return $this->decodeOrThrow($response, 'Nie udało się zweryfikować sesji płatności Stripe.');
    }

    /**
     * Weryfikuje podpis webhooka Stripe-Signature (HMAC-SHA256).
     *
     * @return array<string, mixed>
     */
    public function verifyWebhookSignature(string $payload, string $signatureHeader, string $secret, int $tolerance = 300): array
    {
        $timestamp = null;
        $signatures = [];

        foreach (explode(',', $signatureHeader) as $part) {
            [$k, $v] = array_pad(explode('=', trim($part), 2), 2, '');
            if ($k === 't') {
                $timestamp = $v;
            } elseif ($k === 'v1' && $v !== '') {
                $signatures[] = $v;
            }
        }

        if (! $timestamp || ! ctype_digit($timestamp) || $signatures === []) {
            throw new RuntimeException('Nieprawidłowy nagłówek Stripe-Signature.');
        }

        if (abs(time() - (int) $timestamp) > $tolerance) {
            throw new RuntimeException('Podpis webhooka Stripe wygasł.');
        }

        $expected = hash_hmac('sha256', "{$timestamp}.{$payload}", $secret);
        $valid = false;
        foreach ($signatures as $sig) {
            if (hash_equals($expected, $sig)) {
                $valid = true;
                break;
            }
        }

        if (! $valid) {
            throw new RuntimeException('Nieprawidłowa sygnatura webhooka Stripe.');
        }

        $decoded = json_decode($payload, true);
        if (! is_array($decoded)) {
            throw new RuntimeException('Nieprawidłowy JSON webhooka Stripe.');
        }

        return $decoded;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function post(string $path, array $payload): Response
    {
        $secret = (string) config('services.stripe.secret');

        return Http::withToken($secret)
            ->asForm()
            ->timeout(20)
            ->post(self::API_BASE.$path, $payload);
    }

    /**
     * @param  array<string, mixed>  $query
     */
    private function get(string $path, array $query = []): Response
    {
        $secret = (string) config('services.stripe.secret');

        return Http::withToken($secret)
            ->timeout(20)
            ->get(self::API_BASE.$path, $query);
    }

    /**
     * @return array<string, mixed>
     */
    private function decodeOrThrow(Response $response, string $fallbackMessage): array
    {
        $json = $response->json();

        if (! $response->successful() || ! is_array($json)) {
            $stripeError = is_array($json) ? ($json['error']['message'] ?? null) : null;
            throw new RuntimeException($stripeError ? "{$fallbackMessage} ({$stripeError})" : $fallbackMessage);
        }

        return $json;
    }
}
