<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        $user->loadMissing('roles');

        if (! $user->hasAnyRole($roles)) {
            abort(403, 'Brak uprawnień do tej sekcji platformy.');
        }

        return $next($request);
    }
}
