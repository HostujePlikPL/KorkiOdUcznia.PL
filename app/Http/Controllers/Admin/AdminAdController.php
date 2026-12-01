<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdPlacement;
use App\Services\ActivityLogger;
use App\Services\SafeUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class AdminAdController extends Controller
{
    public function index(): Response
    {
        $ads = AdPlacement::query()
            ->orderBy('slot_key')
            ->orderBy('sort_order')
            ->get()
            ->map(fn (AdPlacement $ad) => [
                'id' => $ad->id,
                'title' => $ad->title,
                'slot_key' => $ad->slot_key,
                'ad_type' => $ad->ad_type,
                'badge_text' => $ad->badge_text,
                'description' => $ad->description ?? '',
                'cta_text' => $ad->cta_text ?? 'Sprawdź',
                'target_url' => $ad->target_url ?? '',
                'image_url' => $ad->image_url,
                'custom_html' => $ad->custom_html ?? '',
                'accent_color' => $ad->accent_color,
                'impressions_count' => $ad->impressions_count,
                'clicks_count' => $ad->clicks_count,
                'ctr' => $ad->impressions_count > 0
                    ? round(($ad->clicks_count / $ad->impressions_count) * 100, 2)
                    : 0,
                'sort_order' => $ad->sort_order,
                'is_active' => $ad->is_active,
            ]);

        return Inertia::render('Admin/Ads/Index', [
            'ads' => $ads,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:160'],
            'slot_key' => ['required', 'in:home_banner,marketplace_sidebar,community_feed,student_dashboard'],
            'ad_type' => ['required', 'in:internal_promo,custom_html'],
            'badge_text' => ['required', 'string', 'max:60'],
            'description' => ['nullable', 'string', 'max:500'],
            'cta_text' => ['nullable', 'string', 'max:60'],
            'target_url' => ['nullable', 'string', 'max:500'],
            'custom_html' => ['nullable', 'string', 'max:10000'],
            'accent_color' => ['required', 'string', 'max:32'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:999'],
            'image' => SafeUploadService::imageRules(false, 2048),
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = SafeUploadService::store($request->file('image'), 'ads', 'public');
        }

        $ad = AdPlacement::create([
            'title' => $validated['title'],
            'slot_key' => $validated['slot_key'],
            'ad_type' => $validated['ad_type'],
            'badge_text' => $validated['badge_text'],
            'description' => $validated['description'] ?? null,
            'cta_text' => $validated['cta_text'] ?? 'Sprawdź',
            'target_url' => $validated['target_url'] ?? '/tutors',
            'custom_html' => $validated['custom_html'] ?? null,
            'accent_color' => $validated['accent_color'],
            'sort_order' => $validated['sort_order'],
            'image_path' => $imagePath,
            'is_active' => true,
        ]);

        Cache::forget('active_ad_placements_v1');

        ActivityLogger::logAdmin($request->user(), 'ads.created', "Dodano reklamę: {$ad->title} ({$ad->slot_key}).", AdPlacement::class, $ad->id, [], $request);

        return back()->with('success', 'Reklama została dodana i aktywowana.');
    }

    public function toggle(Request $request, AdPlacement $ad): RedirectResponse
    {
        $ad->update(['is_active' => ! $ad->is_active]);
        Cache::forget('active_ad_placements_v1');

        ActivityLogger::logAdmin($request->user(), 'ads.toggled', ($ad->is_active ? 'Aktywowano' : 'Wstrzymano')." reklamę: {$ad->title}.", AdPlacement::class, $ad->id, [], $request);

        return back()->with('info', $ad->is_active ? 'Reklama aktywowana.' : 'Reklama wstrzymana.');
    }

    public function destroy(Request $request, AdPlacement $ad): RedirectResponse
    {
        SafeUploadService::deleteIfExists($ad->image_path, 'public');

        $title = $ad->title;
        $id = $ad->id;
        $ad->delete();
        Cache::forget('active_ad_placements_v1');

        ActivityLogger::logAdmin($request->user(), 'ads.deleted', "Usunięto reklamę: {$title}.", AdPlacement::class, $id, [], $request);

        return back()->with('warning', 'Reklama została usunięta.');
    }
}
