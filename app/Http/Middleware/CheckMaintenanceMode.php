<?php

namespace App\Http\Middleware;

use App\Models\PlatformSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! Schema::hasTable('platform_settings')) {
            return $next($request);
        }

        $isMaintenance = (bool) PlatformSetting::getValue('maintenance_mode', false);

        if (! $isMaintenance) {
            return $next($request);
        }

        if ($request->is('admin*') || $request->is('login') || $request->is('logout') || $request->is('up')) {
            return $next($request);
        }

        $user = $request->user();
        if ($user && $user->isAdminPanelMember()) {
            return $next($request);
        }

        return Inertia::render('Maintenance', [
            'message' => PlatformSetting::getValue('maintenance_message', 'Trwają zaplanowane prace techniczne. Wrócimy wkrótce!'),
        ])->toResponse($request)->setStatusCode(503);
    }
}
