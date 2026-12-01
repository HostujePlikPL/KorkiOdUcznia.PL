<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ($user->is_banned || ! $user->is_active)) {
            $reason = $user->is_banned
                ? 'Twoje konto zostało zablokowane'.($user->ban_reason ? ': '.$user->ban_reason : '.')
                : 'Twoje konto jest obecnie nieaktywne.';

            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('error', $reason);
        }

        return $next($request);
    }
}
