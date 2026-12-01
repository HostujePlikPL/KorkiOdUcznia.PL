<?php

namespace App\Http\Middleware;

use App\Models\AdPlacement;
use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\PlatformSetting;
use App\Services\BadgeService;
use App\Services\SafeUploadService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    private static ?bool $hasPlatformSettingsTable = null;

    private static ?bool $hasAdPlacementsTable = null;

    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        $authUser = null;
        if ($user) {
            $user->loadMissing(['roles.permissions', 'profile', 'tutorProfile', 'badges']);

            $unreadNotifications = $user->platformNotifications()->whereNull('read_at')->count();
            $recentNotifications = $user->platformNotifications()
                ->orderByDesc('created_at')
                ->limit(5)
                ->get()
                ->map(fn ($n) => [
                    'id' => $n->id,
                    'type' => $n->type,
                    'title' => $n->title,
                    'body' => $n->body,
                    'action_url' => $n->action_url,
                    'is_read' => $n->read_at !== null,
                    'created_at' => $n->created_at->diffForHumans(),
                ])
                ->all();

            $unreadMessages = Message::query()
                ->whereNull('read_at')
                ->where('sender_id', '!=', $user->id)
                ->whereHas('conversation', function ($q) use ($user) {
                    $q->where('folder', '!=', Conversation::FOLDER_SPAM)
                        ->where(function ($pq) use ($user) {
                            $pq->where('participant_one_id', $user->id)
                                ->orWhere('participant_two_id', $user->id);
                        });
                })
                ->count();

            $pendingTutorBookings = $user->can_teach
                ? Booking::where('tutor_id', $user->id)->where('status', Booking::STATUS_PENDING)->count()
                : 0;

            $messageRequestsCount = Conversation::query()
                ->where('folder', Conversation::FOLDER_REQUESTS)
                ->where('initiated_by', '!=', $user->id)
                ->where(fn ($q) => $q->where('participant_one_id', $user->id)->orWhere('participant_two_id', $user->id))
                ->count();

            $authUser = [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar_url' => $user->avatar_url,
                'points' => $user->points,
                'can_learn' => $user->can_learn,
                'can_teach' => $user->can_teach,
                'is_minor' => $user->is_minor,
                'guardian_consent_status' => $user->guardian_consent_status,
                'is_admin_panel' => $user->isAdminPanelMember(),
                'roles' => $user->roles->pluck('slug')->values()->all(),
                'role_names' => $user->roles->pluck('name')->values()->all(),
                'permissions' => $user->permissionSlugs(),
                'badges' => BadgeService::formatForUser($user),
                'unread_notifications_count' => $unreadNotifications,
                'recent_notifications' => $recentNotifications,
                'unread_messages_count' => $unreadMessages,
                'pending_tutor_bookings_count' => $pendingTutorBookings,
                'message_requests_count' => $messageRequestsCount,
                'profile' => $user->profile ? [
                    'school_type' => $user->profile->school_type,
                    'grade_level' => $user->profile->grade_level,
                    'city' => $user->profile->city,
                ] : null,
                'tutor_profile' => $user->tutorProfile ? [
                    'id' => $user->tutorProfile->id,
                    'is_verified' => $user->tutorProfile->is_verified,
                    'is_visible' => $user->tutorProfile->is_visible,
                    'hourly_rate' => (float) $user->tutorProfile->hourly_rate,
                ] : null,
            ];
        }

        $platform = [
            'name' => 'KorkiOdUcznia.pl',
            'tagline' => 'Uczniowie pomagają uczniom. Ucz się i zarabiaj na swojej wiedzy.',
            'maintenance_mode' => false,
            'logo_url' => null,
            'contact_email' => 'kontakt@korkioducznia.pl',
        ];

        if (self::$hasPlatformSettingsTable !== true && Schema::hasTable('platform_settings')) {
            self::$hasPlatformSettingsTable = true;
        }

        if (self::$hasPlatformSettingsTable === true) {
            $settings = PlatformSetting::getAll();
            $logoPath = $settings['platform_logo_path'] ?? null;
            $platform = [
                'name' => $settings['platform_name'] ?? 'KorkiOdUcznia.pl',
                'tagline' => $settings['platform_tagline'] ?? 'Uczniowie pomagają uczniom. Ucz się i zarabiaj na swojej wiedzy.',
                'maintenance_mode' => (bool) ($settings['maintenance_mode'] ?? false),
                'logo_url' => SafeUploadService::publicUrl($logoPath),
                'contact_email' => $settings['contact_email'] ?? 'kontakt@korkioducznia.pl',
            ];
        }

        $adsBySlot = [];
        if (self::$hasAdPlacementsTable !== true && Schema::hasTable('ad_placements')) {
            self::$hasAdPlacementsTable = true;
        }

        if (self::$hasAdPlacementsTable === true && ! $request->is('admin*')) {
            $cachedAds = Cache::remember('active_ad_placements_v1', 60, function () {
                $activeAds = AdPlacement::currentlyActive()
                    ->orderBy('sort_order')
                    ->get();

                return [
                    'ids' => $activeAds->pluck('id')->all(),
                    'slots' => $activeAds
                        ->groupBy('slot_key')
                        ->map(fn ($group) => $group->first()->toFrontendArray())
                        ->all(),
                ];
            });

            $adIds = $cachedAds['ids'] ?? [];
            $adsBySlot = $cachedAds['slots'] ?? [];

            if ($request->isMethod('GET') && ! $request->header('X-Inertia-Partial-Data') && $adIds !== []) {
                defer(function () use ($adIds): void {
                    AdPlacement::whereIn('id', $adIds)->increment('impressions_count');
                });
            }
        }

        $sessionPrefs = $request->session()->get('display_preferences', []);
        $preferences = [
            'theme' => $user?->profile?->theme ?? ($sessionPrefs['theme'] ?? 'light'),
            'ui_scale' => (int) ($user?->profile?->ui_scale ?? ($sessionPrefs['ui_scale'] ?? 108)),
            'locale' => $user?->profile?->locale ?? ($sessionPrefs['locale'] ?? 'pl'),
            'reduced_motion' => (bool) ($user?->profile?->reduced_motion ?? ($sessionPrefs['reduced_motion'] ?? false)),
        ];
        app()->setLocale($preferences['locale']);

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $authUser,
            ],
            'platform' => $platform,
            'preferences' => $preferences,
            'ads' => $adsBySlot,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
            ],
        ];
    }
}
