<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Report;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminReportController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status');

        $query = Report::query()
            ->with(['reporter', 'reviewer'])
            ->orderByRaw("CASE WHEN status = 'pending' THEN 0 WHEN status = 'in_review' THEN 1 ELSE 2 END")
            ->orderByDesc('created_at');

        if ($status) {
            $query->where('status', $status);
        }

        $reports = $query->paginate(15)->withQueryString()->through(fn (Report $r) => [
            'id' => $r->id,
            'reporter_name' => $r->reporter->name,
            'target_type' => class_basename($r->reportable_type),
            'target_id' => $r->reportable_id,
            'reason' => $r->reason,
            'details' => $r->details,
            'status' => $r->status,
            'reviewer_name' => $r->reviewer?->name,
            'resolution_notes' => $r->resolution_notes,
            'reviewed_at' => $r->reviewed_at?->format('d.m.Y H:i'),
            'created_at' => $r->created_at->format('d.m.Y H:i'),
        ]);

        return Inertia::render('Admin/Reports/Index', [
            'reports' => $reports,
            'statusFilter' => $status ?? '',
        ]);
    }

    public function update(Request $request, Report $report): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,in_review,resolved,dismissed'],
            'resolution_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $report->update([
            'status' => $validated['status'],
            'resolution_notes' => $validated['resolution_notes'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        ActivityLogger::logAdmin($request->user(), 'report.updated', "Rozpatrzono zgłoszenie #{$report->id} ze statusem {$validated['status']}.", Report::class, $report->id, [], $request);

        return back()->with('success', 'Status zgłoszenia został zaktualizowany.');
    }
}
