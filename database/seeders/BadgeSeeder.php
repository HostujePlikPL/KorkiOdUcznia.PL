<?php

namespace Database\Seeders;

use App\Models\Badge;
use App\Models\TutorProfile;
use App\Models\User;
use App\Services\BadgeService;
use Illuminate\Database\Seeder;

class BadgeSeeder extends Seeder
{
    public function run(): void
    {
        $definitions = [
            [
                'slug' => Badge::SLUG_CEO,
                'name' => 'CEO',
                'description' => 'Założyciel i główny architekt platformy KorkiOdUcznia.pl.',
                'icon' => 'Crown',
                'color' => '#F59E0B',
                'category' => 'special',
                'rarity' => 'legendary',
                'is_automatic' => false,
                'sort_order' => 1,
            ],
            [
                'slug' => Badge::SLUG_BETA_TESTER,
                'name' => 'Beta Tester',
                'description' => 'Uczestnik wczesnych testów beta KorkiOdUcznia.pl — współtwórca jakości produktu.',
                'icon' => 'FlaskConical',
                'color' => '#7C3AED',
                'category' => 'special',
                'rarity' => 'epic',
                'is_automatic' => false,
                'sort_order' => 2,
            ],
            [
                'slug' => Badge::SLUG_ONE_YEAR,
                'name' => '1 rok na platformie',
                'description' => 'Z nami od ponad 12 miesięcy! Stały członek społeczności uczniowskiej.',
                'icon' => 'CalendarCheck',
                'color' => '#2563EB',
                'category' => 'tenure',
                'rarity' => 'rare',
                'is_automatic' => true,
                'sort_order' => 3,
            ],
            [
                'slug' => Badge::SLUG_PIONEER,
                'name' => 'Pionier EdTech',
                'description' => 'Jeden z pierwszych 100 aktywnych użytkowników platformy.',
                'icon' => 'Sparkles',
                'color' => '#EC4899',
                'category' => 'special',
                'rarity' => 'epic',
                'is_automatic' => false,
                'sort_order' => 4,
            ],
            [
                'slug' => Badge::SLUG_ADMIN_TEAM,
                'name' => 'Zespół Platformy',
                'description' => 'Administrator lub moderator dbający o bezpieczeństwo społeczności.',
                'icon' => 'Shield',
                'color' => '#0F172A',
                'category' => 'special',
                'rarity' => 'epic',
                'is_automatic' => true,
                'sort_order' => 5,
            ],
            [
                'slug' => Badge::SLUG_VERIFIED_TUTOR,
                'name' => 'Zweryfikowany Mentor',
                'description' => 'Korepetytor z potwierdzoną wiedzą i zweryfikowanym profilem.',
                'icon' => 'ShieldCheck',
                'color' => '#10B981',
                'category' => 'tutoring',
                'rarity' => 'rare',
                'is_automatic' => true,
                'sort_order' => 6,
            ],
            [
                'slug' => Badge::SLUG_TOP_RATED,
                'name' => 'Top Oceniany 4.8+',
                'description' => 'Utrzymuje bardzo wysoką średnią ocen uczniów powyżej 4.8.',
                'icon' => 'Trophy',
                'color' => '#F59E0B',
                'category' => 'tutoring',
                'rarity' => 'epic',
                'is_automatic' => true,
                'sort_order' => 7,
            ],
            [
                'slug' => Badge::SLUG_MENTOR_PRO,
                'name' => 'Mistrz Korepetycji',
                'description' => 'Przeprowadził co najmniej 10 pełnych lekcji w wirtualnej klasie.',
                'icon' => 'GraduationCap',
                'color' => '#2563EB',
                'category' => 'tutoring',
                'rarity' => 'epic',
                'is_automatic' => true,
                'sort_order' => 8,
            ],
            [
                'slug' => Badge::SLUG_AUTHOR_PRO,
                'name' => 'Twórca Poradników',
                'description' => 'Opublikował artykuł edukacyjny pomagający uczniom zrozumieć trudny temat.',
                'icon' => 'Award',
                'color' => '#7C3AED',
                'category' => 'community',
                'rarity' => 'rare',
                'is_automatic' => true,
                'sort_order' => 9,
            ],
            [
                'slug' => Badge::SLUG_COMMUNITY_HELPER,
                'name' => 'Pomocna Dłoń',
                'description' => 'Zdobył minimum 150 punktów pomagając innym na forum i w Q&A.',
                'icon' => 'HeartHandshake',
                'color' => '#10B981',
                'category' => 'community',
                'rarity' => 'rare',
                'is_automatic' => true,
                'sort_order' => 10,
            ],
            [
                'slug' => Badge::SLUG_FIRST_LESSON,
                'name' => 'Pierwsza Lekcja',
                'description' => 'Ukończył pierwszą lekcję w wirtualnej klasie KorkiOdUcznia.pl.',
                'icon' => 'BookOpen',
                'color' => '#2563EB',
                'category' => 'learning',
                'rarity' => 'common',
                'is_automatic' => true,
                'sort_order' => 11,
            ],
        ];

        foreach ($definitions as $def) {
            Badge::updateOrCreate(['slug' => $def['slug']], $def);
        }

        // Ustawienie realistycznego stażu kont założycielskich i testerów (> 1 rok na platformie)
        $veteranEmails = [
            'admin@korkioducznia.pl',
            'anna.admin@korkioducznia.pl',
            'zuzanna.korepetytor@korkioducznia.pl',
            'jakub.korepetytor@korkioducznia.pl',
        ];
        User::whereIn('email', $veteranEmails)->update([
            'created_at' => now()->subMonths(14),
        ]);

        // Wzbogacenie profili korepetytorów o wizualne formaty lekcji i czasy odpowiedzi
        TutorProfile::query()->with('user')->get()->each(function (TutorProfile $tp, int $idx): void {
            $formats = match ($idx % 3) {
                0 => ['Interaktywna tablica HD', 'Plan czasowy i agenda', 'Zadania maturalne CKE', 'Notatki PDF po lekcji'],
                1 => ['Live coding / praktyka', 'Wspólna tablica i schematy', 'Szybkie powtórki przed testem', 'Zadania domowe'],
                default => ['Tłumaczenie krok po kroku', 'Quizy i fiszki', 'Indywidualny plan nauki', 'Podsumowanie po zajęciach'],
            };

            $highlight = match ($idx) {
                0 => 'Finalistka Olimpiady • 94% średnia z matur uczniów',
                1 => 'Laureat konkursów IT • Praktyczne projekty od zera',
                default => 'Indywidualne tempo i jasne materiały powtórkowe',
            };

            $tp->update([
                'response_time_minutes' => [10, 15, 20, 12][$idx % 4],
                'break_between_lessons_minutes' => [10, 15, 5, 10][$idx % 4],
                'lesson_formats' => $tp->lesson_formats ?? $formats,
                'achievements_highlight' => $tp->achievements_highlight ?? $highlight,
            ]);
        });

        // Przyznanie odznak specjalnych (Beta Tester, Pionier) oraz automatyczna synchronizacja dla wszystkich użytkowników
        $betaBadge = Badge::where('slug', Badge::SLUG_BETA_TESTER)->first();
        $pioneerBadge = Badge::where('slug', Badge::SLUG_PIONEER)->first();

        $betaEmails = [
            'admin@korkioducznia.pl',
            'anna.admin@korkioducznia.pl',
            'marek.mod@korkioducznia.pl',
            'zuzanna.korepetytor@korkioducznia.pl',
            'jakub.korepetytor@korkioducznia.pl',
            'michal.uczen@korkioducznia.pl',
        ];

        User::query()->get()->each(function (User $user) use ($betaBadge, $pioneerBadge, $betaEmails): void {
            if ($betaBadge && in_array($user->email, $betaEmails, true)) {
                $user->badges()->syncWithoutDetaching([
                    $betaBadge->id => [
                        'awarded_at' => now()->subMonths(11),
                        'note' => 'Uczestnik zamkniętej fazy Beta KorkiOdUcznia.pl',
                        'is_featured' => true,
                    ],
                ]);
            }

            if ($pioneerBadge && in_array($user->email, ['admin@korkioducznia.pl', 'zuzanna.korepetytor@korkioducznia.pl', 'jakub.korepetytor@korkioducznia.pl'], true)) {
                $user->badges()->syncWithoutDetaching([
                    $pioneerBadge->id => [
                        'awarded_at' => now()->subMonths(13),
                        'note' => 'Pierwsza fala twórców i korepetytorów',
                        'is_featured' => true,
                    ],
                ]);
            }

            BadgeService::syncAutomaticBadges($user);
        });
    }
}
