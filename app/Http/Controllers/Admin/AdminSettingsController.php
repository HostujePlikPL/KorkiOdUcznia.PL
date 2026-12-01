<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use App\Services\ActivityLogger;
use App\Services\SafeUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminSettingsController extends Controller
{
    public function index(): Response
    {
        $logoPath = PlatformSetting::getValue('platform_logo_path');

        return Inertia::render('Admin/Settings/Index', [
            'settings' => [
                'platform_name' => PlatformSetting::getValue('platform_name', 'KorkiOdUcznia.pl'),
                'platform_tagline' => PlatformSetting::getValue('platform_tagline', 'Uczniowie pomagają uczniom. Ucz się i zarabiaj na swojej wiedzy.'),
                'platform_description' => PlatformSetting::getValue('platform_description', ''),
                'platform_commission_percent' => (string) PlatformSetting::getValue('platform_commission_percent', 12),
                'min_lesson_price' => (string) PlatformSetting::getValue('min_lesson_price', 25),
                'max_lesson_price' => (string) PlatformSetting::getValue('max_lesson_price', 250),
                'terms_content' => PlatformSetting::getValue('terms_content', ''),
                'contact_email' => PlatformSetting::getValue('contact_email', 'kontakt@korkioducznia.pl'),
                'contact_phone' => PlatformSetting::getValue('contact_phone', ''),
                'maintenance_mode' => (bool) PlatformSetting::getValue('maintenance_mode', false),
                'maintenance_message' => PlatformSetting::getValue('maintenance_message', ''),
                'logo_url' => SafeUploadService::publicUrl($logoPath),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'platform_name' => ['required', 'string', 'min:2', 'max:80'],
            'platform_tagline' => ['required', 'string', 'max:180'],
            'platform_description' => ['nullable', 'string', 'max:1000'],
            'platform_commission_percent' => ['required', 'numeric', 'min:0', 'max:50'],
            'min_lesson_price' => ['required', 'numeric', 'min:5', 'max:500'],
            'max_lesson_price' => ['required', 'numeric', 'gte:min_lesson_price', 'max:1000'],
            'terms_content' => ['nullable', 'string', 'max:10000'],
            'contact_email' => ['required', 'email', 'max:150'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
            'maintenance_mode' => ['boolean'],
            'maintenance_message' => ['nullable', 'string', 'max:500'],
            'logo' => SafeUploadService::imageRules(false, 2048),
        ]);

        PlatformSetting::setValue('platform_name', $validated['platform_name'], 'string', 'general');
        PlatformSetting::setValue('platform_tagline', $validated['platform_tagline'], 'string', 'general');
        PlatformSetting::setValue('platform_description', $validated['platform_description'] ?? '', 'text', 'general');
        PlatformSetting::setValue('platform_commission_percent', $validated['platform_commission_percent'], 'decimal', 'finance');
        PlatformSetting::setValue('min_lesson_price', $validated['min_lesson_price'], 'decimal', 'finance');
        PlatformSetting::setValue('max_lesson_price', $validated['max_lesson_price'], 'decimal', 'finance');
        PlatformSetting::setValue('terms_content', $validated['terms_content'] ?? '', 'text', 'legal');
        PlatformSetting::setValue('contact_email', $validated['contact_email'], 'string', 'contact');
        PlatformSetting::setValue('contact_phone', $validated['contact_phone'] ?? '', 'string', 'contact');
        PlatformSetting::setValue('maintenance_mode', (bool) ($validated['maintenance_mode'] ?? false), 'boolean', 'system');
        PlatformSetting::setValue('maintenance_message', $validated['maintenance_message'] ?? '', 'text', 'system');

        if ($request->hasFile('logo')) {
            $oldLogo = PlatformSetting::getValue('platform_logo_path');
            SafeUploadService::deleteIfExists($oldLogo, 'public');
            $path = SafeUploadService::store($request->file('logo'), 'platform', 'public');
            PlatformSetting::setValue('platform_logo_path', $path, 'string', 'general');
        }

        ActivityLogger::logAdmin($request->user(), 'settings.updated', 'Zmieniono konfigurację i ustawienia platformy.', null, null, [
            'maintenance_mode' => (bool) ($validated['maintenance_mode'] ?? false),
        ], $request);

        return back()->with('success', 'Ustawienia platformy zostały zapisane.');
    }
}
