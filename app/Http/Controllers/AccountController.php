<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\TutorProfile;
use App\Services\ActivityLogger;
use App\Services\SafeUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function settings(Request $request): Response
    {
        $user = $request->user();
        $user->load(['profile', 'roles', 'tutorProfile']);

        return Inertia::render('Settings/Account', [
            'account' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar_url' => $user->avatar_url,
                'cover_url' => $user->profile?->cover_url,
                'date_of_birth' => $user->date_of_birth?->format('Y-m-d'),
                'is_minor' => $user->is_minor,
                'guardian_consent_status' => $user->guardian_consent_status,
                'guardian_email' => $user->guardian_email,
                'guardian_consented_at' => $user->guardian_consented_at?->format('d.m.Y H:i'),
                'can_learn' => $user->can_learn,
                'can_teach' => $user->can_teach,
                'profile' => [
                    'tagline' => $user->profile?->tagline ?? '',
                    'bio' => $user->profile?->bio ?? '',
                    'school_type' => $user->profile?->school_type ?? '',
                    'grade_level' => $user->profile?->grade_level ?? '',
                    'city' => $user->profile?->city ?? '',
                    'instagram_url' => $user->profile?->instagram_url ?? '',
                    'tiktok_url' => $user->profile?->tiktok_url ?? '',
                    'youtube_url' => $user->profile?->youtube_url ?? '',
                    'discord_handle' => $user->profile?->discord_handle ?? '',
                    'website_url' => $user->profile?->website_url ?? '',
                    'interests' => $user->profile?->interests ?? [],
                    'accent_color' => $user->profile?->accent_color ?? '#2563EB',
                    'theme' => $user->profile?->theme ?? 'light',
                    'ui_scale' => (int) ($user->profile?->ui_scale ?? 108),
                    'locale' => $user->profile?->locale ?? 'pl',
                    'reduced_motion' => (bool) ($user->profile?->reduced_motion ?? false),
                    'show_age_publicly' => (bool) ($user->profile?->show_age_publicly ?? false),
                    'allow_direct_messages' => (bool) ($user->profile?->allow_direct_messages ?? true),
                    'profile_visibility' => $user->profile?->profile_visibility ?? 'public',
                ],
            ],
            'activityLogs' => $user->activityLogs()
                ->orderByDesc('created_at')
                ->limit(25)
                ->get()
                ->map(fn ($log) => [
                    'id' => $log->id,
                    'action' => $log->action,
                    'description' => $log->description,
                    'ip_address' => $log->ip_address,
                    'created_at' => $log->created_at?->format('d.m.Y H:i'),
                ]),
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:100'],
            'tagline' => ['nullable', 'string', 'max:140'],
            'bio' => ['nullable', 'string', 'max:1200'],
            'school_type' => ['nullable', 'string', 'max:64'],
            'grade_level' => ['nullable', 'string', 'max:64'],
            'city' => ['nullable', 'string', 'max:100'],
            'instagram_url' => ['nullable', 'url:http,https', 'max:255'],
            'tiktok_url' => ['nullable', 'url:http,https', 'max:255'],
            'youtube_url' => ['nullable', 'url:http,https', 'max:255'],
            'discord_handle' => ['nullable', 'string', 'max:100'],
            'website_url' => ['nullable', 'url:http,https', 'max:255'],
            'interests' => ['nullable', 'array', 'max:10'],
            'interests.*' => ['string', 'max:40'],
            'accent_color' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'show_age_publicly' => ['boolean'],
            'allow_direct_messages' => ['boolean'],
            'profile_visibility' => ['required', 'in:public,students_only,private'],
            'can_learn' => ['boolean'],
            'can_teach' => ['boolean'],
        ]);

        $canLearn = (bool) ($validated['can_learn'] ?? true);
        $canTeach = (bool) ($validated['can_teach'] ?? false);

        if (! $canLearn && ! $canTeach) {
            return back()->withErrors(['can_learn' => 'Konto musi mieć włączony przynajmniej tryb ucznia lub korepetytora.']);
        }

        $user->update([
            'name' => $validated['name'],
            'can_learn' => $canLearn,
            'can_teach' => $canTeach,
        ]);

        $user->profile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'tagline' => $validated['tagline'] ?? null,
                'bio' => $validated['bio'] ?? null,
                'school_type' => $validated['school_type'] ?? null,
                'grade_level' => $validated['grade_level'] ?? null,
                'city' => $validated['city'] ?? null,
                'instagram_url' => $validated['instagram_url'] ?? null,
                'tiktok_url' => $validated['tiktok_url'] ?? null,
                'youtube_url' => $validated['youtube_url'] ?? null,
                'discord_handle' => $validated['discord_handle'] ?? null,
                'website_url' => $validated['website_url'] ?? null,
                'interests' => $validated['interests'] ?? [],
                'accent_color' => $validated['accent_color'] ?? '#2563EB',
                'show_age_publicly' => (bool) ($validated['show_age_publicly'] ?? false),
                'allow_direct_messages' => (bool) ($validated['allow_direct_messages'] ?? true),
                'profile_visibility' => $validated['profile_visibility'],
            ]
        );

        $adminRoleIds = $user->roles()->whereIn('slug', [Role::MODERATOR, Role::ADMIN, Role::SUPER_ADMIN])->pluck('roles.id')->all();
        $baseRoleSlugs = [];
        if ($canLearn) {
            $baseRoleSlugs[] = Role::STUDENT;
        }
        if ($canTeach) {
            $baseRoleSlugs[] = Role::TUTOR;
            TutorProfile::firstOrCreate(
                ['user_id' => $user->id],
                ['headline' => 'Uczeń-korepetytor na KorkiOdUcznia.pl', 'hourly_rate' => 50.00]
            );
        }
        $baseRoleIds = Role::whereIn('slug', $baseRoleSlugs)->pluck('id')->all();
        $user->roles()->sync(array_unique(array_merge($adminRoleIds, $baseRoleIds)));

        ActivityLogger::logUser($user, 'profile.updated', 'Zaktualizowano personalizację profilu, media społecznościowe i ustawienia prywatności.', [], $request);

        return back()->with('success', 'Personalizacja profilu została zapisana.');
    }

    public function updateAvatar(Request $request): RedirectResponse
    {
        $request->validate([
            'avatar' => SafeUploadService::imageRules(true, 2048),
        ], [
            'avatar.max' => 'Zdjęcie profilowe nie może być większe niż 2 MB.',
        ]);

        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(['user_id' => $user->id]);

        SafeUploadService::deleteIfExists($profile->avatar_path, 'public');

        $path = SafeUploadService::store($request->file('avatar'), 'avatars', 'public');
        $profile->update(['avatar_path' => $path]);

        ActivityLogger::logUser($user, 'profile.avatar_updated', 'Zmieniono zdjęcie profilowe.', [], $request);

        return back()->with('success', 'Avatar został zapisany.');
    }

    public function updateCover(Request $request): RedirectResponse
    {
        $request->validate([
            'cover' => SafeUploadService::imageRules(true, 4096),
        ], [
            'cover.max' => 'Zdjęcie w tle nie może być większe niż 4 MB.',
        ]);

        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(['user_id' => $user->id]);

        SafeUploadService::deleteIfExists($profile->cover_path, 'public');

        $path = SafeUploadService::store($request->file('cover'), 'covers', 'public');
        $profile->update(['cover_path' => $path]);

        ActivityLogger::logUser($user, 'profile.cover_updated', 'Zmieniono baner / okładkę profilu.', [], $request);

        return back()->with('success', 'Baner profilu został zapisany.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ], [
            'current_password.current_password' => 'Obecne hasło jest nieprawidłowe.',
        ]);

        $user = $request->user();
        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        ActivityLogger::logUser($user, 'security.password_changed', 'Zmieniono hasło do konta.', [], $request);

        return back()->with('success', 'Hasło zostało pomyślnie zmienione.');
    }

    public function submitGuardianConsent(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user->is_minor) {
            return back()->with('info', 'Konto jest pełnoletnie i nie wymaga zgody opiekuna.');
        }

        $validated = $request->validate([
            'guardian_email' => ['required', 'email', 'max:150'],
            'guardian_confirmation' => ['accepted'],
        ], [
            'guardian_confirmation.accepted' => 'Wymagane jest potwierdzenie zapoznania się opiekuna z zasadami bezpieczeństwa.',
        ]);

        $user->update([
            'guardian_email' => $validated['guardian_email'],
            'guardian_consent_status' => 'approved',
            'guardian_consented_at' => now(),
        ]);

        ActivityLogger::logUser($user, 'safety.guardian_consent', 'Zarejestrowano zgodę opiekuna prawnego.', [
            'guardian_email' => $validated['guardian_email'],
        ], $request);

        return back()->with('success', 'Zgoda opiekuna została zapisana w strukturze bezpieczeństwa konta.');
    }

    public function updatePreferences(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'theme' => ['required', 'in:light,dark,system'],
            'ui_scale' => ['required', 'integer', 'in:100,108,115,122'],
            'locale' => ['required', 'in:pl,en'],
            'reduced_motion' => ['boolean'],
        ]);

        $user = $request->user();
        $user->profile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'theme' => $validated['theme'],
                'ui_scale' => (int) $validated['ui_scale'],
                'locale' => $validated['locale'],
                'reduced_motion' => (bool) ($validated['reduced_motion'] ?? false),
            ]
        );
        $user->unsetRelation('profile');

        $request->session()->put('display_preferences', [
            'theme' => $validated['theme'],
            'ui_scale' => (int) $validated['ui_scale'],
            'locale' => $validated['locale'],
            'reduced_motion' => (bool) ($validated['reduced_motion'] ?? false),
        ]);
        app()->setLocale($validated['locale']);

        ActivityLogger::logUser($user, 'profile.preferences_updated', 'Zaktualizowano motyw, skalę i język interfejsu.', [
            'theme' => $validated['theme'],
            'ui_scale' => $validated['ui_scale'],
            'locale' => $validated['locale'],
        ], $request);

        return back()->with('success', $validated['locale'] === 'en'
            ? 'Display preferences saved.'
            : 'Zapisano ustawienia wyglądu, skali i języka.');
    }

    public function updateDisplayPreferences(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'theme' => ['nullable', 'in:light,dark,system'],
            'ui_scale' => ['nullable', 'integer', 'in:100,108,115,122'],
            'locale' => ['nullable', 'in:pl,en'],
            'reduced_motion' => ['nullable', 'boolean'],
        ]);

        $current = $request->session()->get('display_preferences', [
            'theme' => $request->user()?->profile?->theme ?? 'light',
            'ui_scale' => (int) ($request->user()?->profile?->ui_scale ?? 108),
            'locale' => $request->user()?->profile?->locale ?? 'pl',
            'reduced_motion' => (bool) ($request->user()?->profile?->reduced_motion ?? false),
        ]);

        $merged = [
            'theme' => $validated['theme'] ?? $current['theme'],
            'ui_scale' => (int) ($validated['ui_scale'] ?? $current['ui_scale']),
            'locale' => $validated['locale'] ?? $current['locale'],
            'reduced_motion' => array_key_exists('reduced_motion', $validated) && $validated['reduced_motion'] !== null
                ? (bool) $validated['reduced_motion']
                : (bool) $current['reduced_motion'],
        ];

        $request->session()->put('display_preferences', $merged);
        app()->setLocale($merged['locale']);

        if ($user = $request->user()) {
            $user->profile()->updateOrCreate(['user_id' => $user->id], $merged);
            $user->unsetRelation('profile');
        }

        return back();
    }
}
