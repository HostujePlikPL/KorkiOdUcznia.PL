<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Badge;
use App\Models\Booking;
use App\Models\Role;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\BadgeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminUserController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'role', 'status', 'minor']);

        $query = User::query()
            ->with(['roles', 'profile'])
            ->orderByDesc('created_at');

        if (! empty($filters['search'])) {
            $term = trim((string) $filters['search']);
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%");
            });
        }

        if (! empty($filters['role'])) {
            $query->whereHas('roles', fn ($rq) => $rq->where('slug', $filters['role']));
        }

        if (($filters['status'] ?? '') === 'active') {
            $query->where('is_active', true)->where('is_banned', false);
        } elseif (($filters['status'] ?? '') === 'inactive') {
            $query->where('is_active', false);
        } elseif (($filters['status'] ?? '') === 'banned') {
            $query->where('is_banned', true);
        }

        if (($filters['minor'] ?? '') === '1') {
            $query->where('is_minor', true);
        }

        $users = $query->paginate(15)->withQueryString()->through(fn (User $u) => [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'avatar_url' => $u->avatar_url,
            'roles' => $u->roles->pluck('name')->values()->all(),
            'role_slugs' => $u->roles->pluck('slug')->values()->all(),
            'is_active' => $u->is_active,
            'is_banned' => $u->is_banned,
            'is_minor' => $u->is_minor,
            'guardian_consent_status' => $u->guardian_consent_status,
            'points' => $u->points,
            'last_login_at' => $u->last_login_at?->format('d.m.Y H:i'),
            'created_at' => $u->created_at->format('d.m.Y'),
        ]);

        $roles = Role::all(['id', 'slug', 'name']);

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'roles' => $roles,
            'filters' => $filters,
        ]);
    }

    public function show(Request $request, User $user): Response
    {
        BadgeService::syncAutomaticBadges($user);
        $user->load(['roles', 'profile', 'tutorProfile', 'badges']);

        $bookings = Booking::query()
            ->where(fn ($q) => $q->where('student_id', $user->id)->orWhere('tutor_id', $user->id))
            ->with(['student', 'tutor', 'subject'])
            ->orderByDesc('scheduled_start_at')
            ->limit(15)
            ->get()
            ->map(fn (Booking $b) => [
                'id' => $b->id,
                'booking_code' => $b->booking_code,
                'role_in_booking' => $b->student_id === $user->id ? 'Uczeń' : 'Korepetytor',
                'other_name' => $b->student_id === $user->id ? $b->tutor->name : $b->student->name,
                'subject_name' => $b->subject->name,
                'status' => $b->status,
                'scheduled_start_at' => $b->scheduled_start_at->format('d.m.Y H:i'),
            ]);

        $activityLogs = $user->activityLogs()
            ->orderByDesc('created_at')
            ->limit(25)
            ->get()
            ->map(fn ($l) => [
                'id' => $l->id,
                'action' => $l->action,
                'description' => $l->description,
                'ip_address' => $l->ip_address,
                'created_at' => $l->created_at?->format('d.m.Y H:i'),
            ]);

        return Inertia::render('Admin/Users/Show', [
            'managedUser' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar_url' => $user->avatar_url,
                'is_active' => $user->is_active,
                'is_banned' => $user->is_banned,
                'ban_reason' => $user->ban_reason,
                'is_minor' => $user->is_minor,
                'guardian_consent_status' => $user->guardian_consent_status,
                'guardian_email' => $user->guardian_email,
                'can_learn' => $user->can_learn,
                'can_teach' => $user->can_teach,
                'points' => $user->points,
                'city' => $user->profile?->city ?? '',
                'school_type' => $user->profile?->school_type ?? '',
                'grade_level' => $user->profile?->grade_level ?? '',
                'role_slugs' => $user->roles->pluck('slug')->values()->all(),
                'created_at' => $user->created_at->format('d.m.Y H:i'),
            ],
            'allRoles' => Role::all(['id', 'slug', 'name']),
            'userBadges' => BadgeService::formatForUser($user),
            'allBadges' => Badge::orderBy('sort_order')->get(['id', 'slug', 'name', 'description', 'icon', 'color', 'rarity']),
            'bookings' => $bookings,
            'activityLogs' => $activityLogs,
        ]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email,'.$user->id],
            'city' => ['nullable', 'string', 'max:100'],
            'school_type' => ['nullable', 'string', 'max:64'],
            'grade_level' => ['nullable', 'string', 'max:64'],
            'guardian_consent_status' => ['required', 'in:not_required,pending,approved'],
        ]);

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'guardian_consent_status' => $validated['guardian_consent_status'],
        ]);

        $user->profile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'city' => $validated['city'] ?? null,
                'school_type' => $validated['school_type'] ?? null,
                'grade_level' => $validated['grade_level'] ?? null,
            ]
        );

        ActivityLogger::logAdmin($request->user(), 'user.updated', "Zaktualizowano dane użytkownika {$user->name}.", User::class, $user->id, [], $request);

        return back()->with('success', 'Dane użytkownika zostały zaktualizowane.');
    }

    public function updateRoles(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'roles' => ['required', 'array', 'min:1'],
            'roles.*' => ['exists:roles,slug'],
        ]);

        if ($user->id === $request->user()->id && ! in_array(Role::SUPER_ADMIN, $validated['roles'], true)) {
            return back()->with('error', 'Nie możesz odebrać sobie roli Super Admina.');
        }

        $roleIds = Role::whereIn('slug', $validated['roles'])->pluck('id')->all();
        $user->roles()->sync($roleIds);
        $user->update([
            'can_learn' => in_array(Role::STUDENT, $validated['roles'], true),
            'can_teach' => in_array(Role::TUTOR, $validated['roles'], true),
        ]);

        ActivityLogger::logAdmin($request->user(), 'user.roles_changed', "Zmieniono role użytkownika {$user->name} na: ".implode(', ', $validated['roles']), User::class, $user->id, [
            'roles' => $validated['roles'],
        ], $request);

        return back()->with('success', 'Role użytkownika zostały zaktualizowane.');
    }

    public function toggleActive(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'Nie możesz dezaktywować własnego konta.');
        }

        $user->update(['is_active' => ! $user->is_active]);

        $state = $user->is_active ? 'aktywowano' : 'dezaktywowano';
        ActivityLogger::logAdmin($request->user(), 'user.status_changed', "Konto {$user->name} zostało {$state}.", User::class, $user->id, [], $request);

        return back()->with('info', "Konto zostało {$state}.");
    }

    public function toggleBan(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id) {
            return back()->with('error', 'Nie możesz zablokować własnego konta.');
        }

        if ($user->is_banned) {
            $user->update([
                'is_banned' => false,
                'ban_reason' => null,
                'banned_at' => null,
            ]);
            ActivityLogger::logAdmin($request->user(), 'user.unbanned', "Odblokowano konto użytkownika {$user->name}.", User::class, $user->id, [], $request);

            return back()->with('success', 'Konto zostało odblokowane.');
        }

        $validated = $request->validate([
            'ban_reason' => ['required', 'string', 'min:3', 'max:500'],
        ]);

        $user->update([
            'is_banned' => true,
            'ban_reason' => $validated['ban_reason'],
            'banned_at' => now(),
        ]);

        ActivityLogger::logAdmin($request->user(), 'user.banned', "Zablokowano konto {$user->name}. Powód: {$validated['ban_reason']}", User::class, $user->id, [], $request);

        return back()->with('warning', 'Konto użytkownika zostało zablokowane.');
    }

    public function grantBadge(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'badge_id' => ['required', 'integer', 'exists:badges,id'],
            'note' => ['nullable', 'string', 'max:200'],
        ]);

        $badge = Badge::findOrFail($validated['badge_id']);
        $user->badges()->syncWithoutDetaching([
            $badge->id => [
                'awarded_at' => now(),
                'awarded_by' => $request->user()->id,
                'note' => $validated['note'] ?: 'Przyznano przez administratora',
                'is_featured' => true,
            ],
        ]);

        ActivityLogger::logAdmin($request->user(), 'user.badge_granted', "Przyznano odznakę „{$badge->name}” użytkownikowi {$user->name}.", User::class, $user->id, [
            'badge_slug' => $badge->slug,
        ], $request);

        return back()->with('success', "Przyznano odznakę „{$badge->name}”.");
    }

    public function revokeBadge(Request $request, User $user, Badge $badge): RedirectResponse
    {
        $user->badges()->detach($badge->id);

        ActivityLogger::logAdmin($request->user(), 'user.badge_revoked', "Odebrano odznakę „{$badge->name}” użytkownikowi {$user->name}.", User::class, $user->id, [
            'badge_slug' => $badge->slug,
        ], $request);

        return back()->with('info', "Odebrano odznakę „{$badge->name}”.");
    }
}
