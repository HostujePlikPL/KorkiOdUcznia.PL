<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetController extends Controller
{
    public function showForgotForm(): Response
    {
        return Inertia::render('Auth/ForgotPassword');
    }

    public function sendResetLink(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if ($user) {
            $token = Str::random(64);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                ['token' => Hash::make($token), 'created_at' => now()]
            );

            // Lokalny tryb developerski: logujemy informację zamiast wymagać zewnętrznego serwera SMTP
            ActivityLogger::logUser($user, 'auth.password_reset_requested', 'Wygenerowano link do resetu hasła (tryb lokalny).', [], $request);

            return back()->with('info', 'Jeśli podany adres istnieje w bazie, wygenerowaliśmy instrukcję resetu hasła (w środowisku lokalnym sprawdź log aplikacji lub użyj bezpośredniego formularza resetu).')
                ->with('local_reset_url', route('password.reset', ['token' => $token, 'email' => $user->email]));
        }

        return back()->with('info', 'Jeśli podany adres istnieje w bazie, instrukcja resetu hasła została przygotowana.');
    }

    public function showResetForm(Request $request, string $token): Response
    {
        return Inertia::render('Auth/ResetPassword', [
            'token' => $token,
            'email' => (string) $request->query('email', ''),
        ]);
    }

    public function reset(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        $record = DB::table('password_reset_tokens')->where('email', $validated['email'])->first();

        if (! $record || ! Hash::check($validated['token'], $record->token)) {
            return back()->withErrors(['email' => 'Token resetu hasła jest nieprawidłowy lub wygasł.']);
        }

        $user = User::where('email', $validated['email'])->first();
        if (! $user) {
            return back()->withErrors(['email' => 'Nie znaleziono użytkownika.']);
        }

        $user->forceFill(['password' => Hash::make($validated['password'])])->save();
        DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();

        ActivityLogger::logUser($user, 'auth.password_reset', 'Hasło zostało pomyślnie zresetowane.', [], $request);

        return redirect()->route('login')->with('success', 'Hasło zostało zmienione. Możesz się teraz zalogować.');
    }
}
