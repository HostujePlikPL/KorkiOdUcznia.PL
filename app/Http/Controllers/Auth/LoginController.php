<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['boolean'],
        ]);

        $throttleKey = Str::transliterate(Str::lower($credentials['email']).'|'.$request->ip());

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            throw ValidationException::withMessages([
                'email' => "Zbyt wiele prób logowania. Spróbuj ponownie za {$seconds} s.",
            ]);
        }

        if (! Auth::attempt(['email' => $credentials['email'], 'password' => $credentials['password']], (bool) ($credentials['remember'] ?? false))) {
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages([
                'email' => 'Nieprawidłowy adres e-mail lub hasło.',
            ]);
        }

        $user = Auth::user();

        if ($user->is_banned || ! $user->is_active) {
            Auth::logout();
            throw ValidationException::withMessages([
                'email' => $user->is_banned
                    ? 'To konto zostało zablokowane'.($user->ban_reason ? ': '.$user->ban_reason : '.')
                    : 'To konto jest obecnie nieaktywne.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        $request->session()->regenerate();

        $user->forceFill(['last_login_at' => now()])->save();
        $user->loadMissing('roles');

        ActivityLogger::logUser($user, 'auth.login', 'Zalogowano się do platformy.', [], $request);

        if ($user->isAdminPanelMember()) {
            ActivityLogger::logAdmin($user, 'admin.login', 'Administrator zalogował się do systemu.', null, null, [], $request);

            return redirect()->intended(route('admin.dashboard'));
        }

        if ($user->can_teach && ! $user->can_learn) {
            return redirect()->intended(route('tutor.dashboard'));
        }

        return redirect()->intended(route('student.dashboard'));
    }

    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user) {
            ActivityLogger::logUser($user, 'auth.logout', 'Wylogowano się z platformy.', [], $request);
        }

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home')->with('success', 'Wylogowano pomyślnie.');
    }
}
