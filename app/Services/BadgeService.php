<?php

namespace App\Services;

use App\Models\Badge;
use App\Models\BlogPost;
use App\Models\Booking;
use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Schema;

class BadgeService
{
    private static ?bool $tablesAvailable = null;

    private static ?bool $blogPostsAvailable = null;

    private static function badgeTablesReady(): bool
    {
        if (self::$tablesAvailable === true) {
            return true;
        }

        $ready = Schema::hasTable('badges') && Schema::hasTable('user_badges');
        if ($ready) {
            self::$tablesAvailable = true;
        }

        return $ready;
    }

    /**
     * Sprawdza i przyznaje automatyczne odznaki na podstawie stażu, ról i aktywności.
     */
    public static function syncAutomaticBadges(User $user): void
    {
        if (! self::badgeTablesReady()) {
            return;
        }

        $badgesBySlug = Badge::query()->get()->keyBy('slug');
        if ($badgesBySlug->isEmpty()) {
            return;
        }

        $user->loadMissing(['roles', 'tutorProfile', 'badges']);
        $existingSlugs = $user->badges->pluck('slug')->flip();

        $award = function (string $slug, ?string $note = null) use ($user, $badgesBySlug, $existingSlugs): void {
            if ($existingSlugs->has($slug) || ! $badgesBySlug->has($slug)) {
                return;
            }

            $badge = $badgesBySlug->get($slug);
            $user->badges()->attach($badge->id, [
                'awarded_at' => now(),
                'note' => $note,
                'is_featured' => true,
            ]);
            $existingSlugs->put($slug, true);
        };

        if ($user->hasRole(Role::SUPER_ADMIN)) {
            $award(Badge::SLUG_CEO, 'Założyciel i zarządzający platformą KorkiOdUcznia.pl');
        }

        if ($user->hasAnyRole([Role::ADMIN, Role::MODERATOR])) {
            $award(Badge::SLUG_ADMIN_TEAM, 'Zespół administracji i moderacji');
        }

        if ($user->created_at && $user->created_at->lte(now()->subYear())) {
            $award(Badge::SLUG_ONE_YEAR, 'Ponad rok aktywności na platformie');
        }

        if ($user->tutorProfile?->is_verified) {
            $award(Badge::SLUG_VERIFIED_TUTOR, 'Profil zweryfikowany przez zespół platformy');
        }

        if (($user->tutorProfile?->lessons_completed_count ?? 0) >= 10) {
            $award(Badge::SLUG_MENTOR_PRO, 'Minimum 10 przeprowadzonych lekcji');
        }

        if (($user->tutorProfile?->rating_avg ?? 0) >= 4.8 && ($user->tutorProfile?->reviews_count ?? 0) >= 2) {
            $award(Badge::SLUG_TOP_RATED, 'Wysoka średnia ocen uczniów (4.8+)');
        }

        $completedCount = Booking::query()
            ->where('status', Booking::STATUS_COMPLETED)
            ->where(fn ($q) => $q->where('student_id', $user->id)->orWhere('tutor_id', $user->id))
            ->count();

        if ($completedCount >= 1) {
            $award(Badge::SLUG_FIRST_LESSON, 'Pierwsza ukończona lekcja na platformie');
        }

        if ($user->points >= 150) {
            $award(Badge::SLUG_COMMUNITY_HELPER, 'Aktywne wsparcie społeczności (150+ pkt)');
        }

        if (self::$blogPostsAvailable !== true && Schema::hasTable('blog_posts')) {
            self::$blogPostsAvailable = true;
        }

        if (self::$blogPostsAvailable === true && BlogPost::where('user_id', $user->id)->where('status', 'published')->exists()) {
            $award(Badge::SLUG_AUTHOR_PRO, 'Autor artykułu edukacyjnego na blogu');
        }
    }

    /**
     * Formatuje listę odznak użytkownika dla UI.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function formatForUser(User $user, ?int $limit = null): array
    {
        if (! self::badgeTablesReady()) {
            return [];
        }

        $user->loadMissing('badges');

        $badges = $user->badges
            ->sortBy('sort_order')
            ->values();

        if ($limit !== null) {
            $badges = $badges->take($limit);
        }

        return $badges->map(fn (Badge $badge) => [
            'id' => $badge->id,
            'slug' => $badge->slug,
            'name' => $badge->name,
            'description' => $badge->description,
            'icon' => $badge->icon,
            'color' => $badge->color,
            'category' => $badge->category,
            'rarity' => $badge->rarity,
            'awarded_at' => $badge->pivot?->awarded_at
                ? Carbon::parse($badge->pivot->awarded_at)->format('d.m.Y')
                : null,
            'note' => $badge->pivot?->note,
        ])->values()->all();
    }
}
