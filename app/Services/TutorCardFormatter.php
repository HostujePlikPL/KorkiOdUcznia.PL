<?php

namespace App\Services;

use App\Models\User;

class TutorCardFormatter
{
    private const DAY_NAMES = [
        1 => 'Pn',
        2 => 'Wt',
        3 => 'Śr',
        4 => 'Cz',
        5 => 'Pt',
        6 => 'Sb',
        7 => 'Nd',
    ];

    /**
     * @param  array<int, int>  $favoriteIds
     * @return array<string, mixed>
     */
    public static function format(User $tutor, array $favoriteIds = []): array
    {
        $tp = $tutor->tutorProfile;

        $days = $tutor->availabilities
            ->where('is_active', true)
            ->pluck('day_of_week')
            ->filter()
            ->unique()
            ->sort()
            ->map(fn ($day) => self::DAY_NAMES[$day] ?? '')
            ->filter()
            ->values()
            ->all();

        return [
            'id' => $tutor->id,
            'name' => $tutor->name,
            'avatar_url' => $tutor->avatar_url,
            'cover_url' => $tutor->profile?->cover_url,
            'accent_color' => $tutor->profile?->accent_color ?? '#2563EB',
            'city' => $tutor->profile?->city,
            'school_type' => $tutor->profile?->school_type,
            'grade_level' => $tutor->profile?->grade_level,
            'headline' => $tp?->headline ?? 'Korepetytor na KorkiOdUcznia.pl',
            'achievements_highlight' => $tp?->achievements_highlight,
            'tagline' => $tutor->profile?->tagline,
            'bio' => $tp?->bio ?? $tutor->profile?->bio ?? '',
            'hourly_rate' => (float) ($tp?->hourly_rate ?? 50),
            'response_time_minutes' => (int) ($tp?->response_time_minutes ?? 15),
            'break_between_lessons_minutes' => (int) ($tp?->break_between_lessons_minutes ?? 10),
            'rating_avg' => (float) ($tp?->rating_avg ?? 0),
            'reviews_count' => (int) ($tp?->reviews_count ?? 0),
            'lessons_completed_count' => (int) ($tp?->lessons_completed_count ?? 0),
            'is_verified' => (bool) ($tp?->is_verified ?? false),
            'is_promoted' => $tp ? $tp->isActivelyPromoted() : false,
            'promoted_until' => $tp?->promoted_until?->format('d.m.Y'),
            'is_accepting_students' => (bool) ($tp?->is_accepting_students ?? true),
            'education_levels' => $tp?->education_levels ?? [],
            'badges' => BadgeService::formatForUser($tutor, 4),
            'subjects' => $tp
                ? $tp->tutorSubjects->map(fn ($ts) => [
                    'id' => $ts->subject_id,
                    'name' => $ts->subject?->name ?? '',
                    'slug' => $ts->subject?->slug ?? '',
                    'color' => $ts->subject?->color ?? '#2563EB',
                    'level' => $ts->level,
                    'price_per_hour' => $ts->price_per_hour ? (float) $ts->price_per_hour : null,
                ])->values()->all()
                : [],
            'availability_summary' => $days,
            'is_favorite' => in_array($tutor->id, $favoriteIds, true),
        ];
    }
}
