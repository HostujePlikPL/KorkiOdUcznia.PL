<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminLogController extends Controller
{
    public function index(Request $request): Response
    {
        $action = $request->query('action');

        $query = AdminActivityLog::query()
            ->with('actor')
            ->orderByDesc('created_at');

        if ($action) {
            $query->where('action', 'like', "%{$action}%");
        }

        $logs = $query->paginate(25)->withQueryString()->through(fn (AdminActivityLog $l) => [
            'id' => $l->id,
            'actor_name' => $l->actor?->name ?? 'System',
            'actor_email' => $l->actor?->email ?? '',
            'action' => $l->action,
            'description' => $l->description,
            'ip_address' => $l->ip_address,
            'created_at' => $l->created_at?->format('d.m.Y H:i:s'),
        ]);

        return Inertia::render('Admin/Logs/Index', [
            'logs' => $logs,
            'actionFilter' => $action ?? '',
        ]);
    }
}
