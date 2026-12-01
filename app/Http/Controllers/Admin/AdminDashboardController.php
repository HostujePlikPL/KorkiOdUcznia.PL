<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Answer;
use App\Models\Booking;
use App\Models\PlatformSetting;
use App\Models\Question;
use App\Models\Report;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $canViewFinance = $user->hasPermission('finance.view');

        $stats = [
            'total_users' => User::count(),
            'students_count' => User::where('can_learn', true)->count(),
            'tutors_count' => User::where('can_teach', true)->count(),
            'new_users_7d' => User::where('created_at', '>=', now()->subDays(7))->count(),
            'total_bookings' => Booking::count(),
            'completed_bookings' => Booking::where('status', Booking::STATUS_COMPLETED)->count(),
            'cancelled_bookings' => Booking::where('status', Booking::STATUS_CANCELLED)->count(),
            'questions_count' => Question::count(),
            'answers_count' => Answer::count(),
            'pending_reports' => Report::whereIn('status', [Report::STATUS_PENDING, Report::STATUS_IN_REVIEW])->count(),
        ];

        // Aktywność z ostatnich 7 dni (prawdziwe liczby z bazy MySQL)
        $activitySeries = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = now()->subDays($i);
            $dayStr = $day->format('Y-m-d');
            $activitySeries[] = [
                'label' => $day->format('d.m'),
                'bookings' => Booking::whereDate('created_at', $dayStr)->count(),
                'questions' => Question::whereDate('created_at', $dayStr)->count(),
                'users' => User::whereDate('created_at', $dayStr)->count(),
            ];
        }

        $subjectDistribution = Subject::query()
            ->withCount('bookings')
            ->orderByDesc('bookings_count')
            ->limit(6)
            ->get()
            ->map(fn (Subject $s) => [
                'name' => $s->name,
                'color' => $s->color,
                'count' => $s->bookings_count,
            ]);

        $recentLogs = AdminActivityLog::query()
            ->with('actor')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get()
            ->map(fn (AdminActivityLog $l) => [
                'id' => $l->id,
                'actor_name' => $l->actor?->name ?? 'System',
                'action' => $l->action,
                'description' => $l->description,
                'created_at' => $l->created_at?->format('d.m.Y H:i'),
            ]);

        // Dane finansowe dostępne wyłącznie dla ról z uprawnieniem finance.view (nigdy dla Moderatora!)
        $financeSummary = null;
        if ($canViewFinance) {
            $grossVolume = (float) Booking::where('status', Booking::STATUS_COMPLETED)->sum('total_price_snapshot');
            $commissionPct = (float) PlatformSetting::getValue('platform_commission_percent', 12);
            $financeSummary = [
                'completed_volume_pln' => $grossVolume,
                'commission_percent' => $commissionPct,
                'estimated_commission_pln' => round($grossVolume * ($commissionPct / 100), 2),
            ];
        }

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'activitySeries' => $activitySeries,
            'subjectDistribution' => $subjectDistribution,
            'recentLogs' => $recentLogs,
            'financeSummary' => $financeSummary,
        ]);
    }
}
