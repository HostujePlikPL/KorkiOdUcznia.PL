<?php

namespace App\Http\Controllers;

use App\Models\TutorProfile;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use App\Services\StripeConnectService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class TutorPayoutController extends Controller
{
    public function connect(Request $request, StripeConnectService $stripe): Response|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->can_teach, 403);

        $profile = TutorProfile::firstOrCreate(
            ['user_id' => $user->id],
            ['headline' => 'Uczeń-korepetytor na KorkiOdUcznia.pl', 'hourly_rate' => 50.00]
        );

        // Gdy klucze Stripe są wpisane w .env -> prawdziwe przekierowanie na Stripe Connect Express (osoba prywatna / IBAN)
        if ($stripe->isConfigured()) {
            try {
                $account = $stripe->createOrReuseExpressAccount($profile, $user);
                $onboardingUrl = $stripe->createAccountOnboardingLink(
                    (string) $account['id'],
                    route('tutor.payouts.connect'),
                    route('tutor.payouts.return')
                );

                return Inertia::location($onboardingUrl);
            } catch (Throwable $e) {
                return back()->with('error', $e->getMessage());
            }
        }

        // Gdy w lokalnym .env nie ma jeszcze klucza STRIPE_SECRET -> obsługa szybkiego podpięcia numeru IBAN w trybie lokalnym
        $validated = $request->validate([
            'iban' => ['required', 'string', 'min:10', 'max:34'],
            'bank_name' => ['nullable', 'string', 'max:120'],
        ], [
            'iban.required' => 'Podaj numer konta bankowego (IBAN).',
            'iban.min' => 'Numer konta jest za krótki.',
        ]);

        $normalized = preg_replace('/\s+/', '', strtoupper($validated['iban'])) ?: '';
        $last4 = substr($normalized, -4);

        $profile->update([
            'stripe_account_id' => $profile->stripe_account_id ?: 'acct_local_'.Str::lower(Str::random(12)),
            'stripe_details_submitted' => true,
            'stripe_charges_enabled' => true,
            'stripe_payouts_enabled' => true,
            'stripe_bank_last4' => $last4,
            'stripe_bank_name' => $validated['bank_name'] ?: 'Polski rachunek bankowy (IBAN)',
            'stripe_connected_at' => $profile->stripe_connected_at ?? now(),
        ]);

        ActivityLogger::logUser($user, 'tutor.payout_connected', "Podpięto konto bankowe końcówka ****{$last4} do wypłat.", [], $request);

        return back()->with('success', "Konto bankowe (****{$last4}) zostało podpięte do wypłat!");
    }

    public function handleReturn(Request $request, StripeConnectService $stripe): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->can_teach, 403);

        $profile = TutorProfile::where('user_id', $user->id)->first();
        if (! $profile || ! $profile->stripe_account_id) {
            return redirect()->route('tutor.earnings')->with('warning', 'Rozpocznij podpinanie konta bankowego w Stripe.');
        }

        if ($stripe->isConfigured()) {
            try {
                $profile = $stripe->syncAccountStatus($profile);
            } catch (Throwable $e) {
                return redirect()->route('tutor.earnings')->with('error', $e->getMessage());
            }
        }

        if ($profile->stripe_payouts_enabled) {
            NotificationService::send(
                $user->id,
                'payout_ready',
                'Konto bankowe gotowe do wypłat!',
                'Twoje konto wypłat zostało zweryfikowane. Środki za opłacone lekcje i napiwki będą trafiać bezpośrednio na Twój rachunek.',
                route('tutor.earnings')
            );

            return redirect()->route('tutor.earnings')->with('success', 'Konto bankowe zostało zweryfikowane i podpięte do wypłat!');
        }

        return redirect()->route('tutor.earnings')->with('info', 'Dane zostały zapisane — dokończ brakujące kroki w Stripe, aby aktywować wypłaty.');
    }

    public function dashboard(Request $request, StripeConnectService $stripe): Response|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->can_teach, 403);

        $profile = TutorProfile::where('user_id', $user->id)->first();
        if (! $profile || ! $profile->stripe_account_id) {
            return back()->with('error', 'Najpierw podepnij konto bankowe do wypłat.');
        }

        if (! $stripe->isConfigured()) {
            return back()->with('info', 'Panel Stripe Express otwiera się automatycznie po skonfigurowaniu kluczy STRIPE_SECRET w .env.');
        }

        try {
            $url = $stripe->createExpressDashboardLink($profile->stripe_account_id);

            return Inertia::location($url);
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function disconnect(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->can_teach, 403);

        $profile = TutorProfile::where('user_id', $user->id)->first();
        if ($profile) {
            $profile->update([
                'stripe_account_id' => null,
                'stripe_details_submitted' => false,
                'stripe_charges_enabled' => false,
                'stripe_payouts_enabled' => false,
                'stripe_bank_last4' => null,
                'stripe_bank_name' => null,
                'stripe_connected_at' => null,
            ]);
        }

        ActivityLogger::logUser($user, 'tutor.payout_disconnected', 'Odłączono konto bankowe do wypłat.', [], $request);

        return back()->with('info', 'Konto wypłat zostało odłączone. Możesz w każdej chwili podpiąć nowy rachunek.');
    }
}
