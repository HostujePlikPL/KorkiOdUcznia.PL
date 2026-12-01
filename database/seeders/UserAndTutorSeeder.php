<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Subject;
use App\Models\TutorAvailability;
use App\Models\TutorProfile;
use App\Models\TutorSubject;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserAndTutorSeeder extends Seeder
{
    public function run(): void
    {
        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();
        $tutorRole = Role::where('slug', Role::TUTOR)->firstOrFail();
        $modRole = Role::where('slug', Role::MODERATOR)->firstOrFail();
        $adminRole = Role::where('slug', Role::ADMIN)->firstOrFail();
        $superAdminRole = Role::where('slug', Role::SUPER_ADMIN)->firstOrFail();

        $subjects = Subject::all()->keyBy('slug');

        // 1. Super Admin
        $superAdmin = User::updateOrCreate(
            ['email' => 'admin@korkioducznia.pl'],
            [
                'name' => 'Dominik Kowalski',
                'password' => Hash::make('Admin123!@#'),
                'email_verified_at' => now(),
                'is_active' => true,
                'can_learn' => true,
                'can_teach' => false,
                'points' => 520,
                'last_login_at' => now()->subHours(2),
            ]
        );
        $superAdmin->roles()->sync([$superAdminRole->id, $studentRole->id]);
        UserProfile::updateOrCreate(['user_id' => $superAdmin->id], [
            'bio' => 'Założyciel i główny administrator KorkiOdUcznia.pl.',
            'city' => 'Warszawa',
            'school_type' => 'Uczelnia wyższa',
            'grade_level' => 'Studia',
        ]);

        // 2. Administrator
        $admin = User::updateOrCreate(
            ['email' => 'anna.admin@korkioducznia.pl'],
            [
                'name' => 'Anna Nowakowska',
                'password' => Hash::make('Admin123!@#'),
                'email_verified_at' => now(),
                'is_active' => true,
                'can_learn' => true,
                'can_teach' => false,
                'points' => 240,
            ]
        );
        $admin->roles()->sync([$adminRole->id]);
        UserProfile::updateOrCreate(['user_id' => $admin->id], [
            'bio' => 'Koordynatorka jakości lekcji i wsparcia użytkowników.',
            'city' => 'Kraków',
        ]);

        // 3. Moderator
        $moderator = User::updateOrCreate(
            ['email' => 'marek.mod@korkioducznia.pl'],
            [
                'name' => 'Marek Zieliński',
                'password' => Hash::make('Moderator123!'),
                'email_verified_at' => now(),
                'is_active' => true,
                'can_learn' => true,
                'can_teach' => false,
                'points' => 310,
            ]
        );
        $moderator->roles()->sync([$modRole->id, $studentRole->id]);
        UserProfile::updateOrCreate(['user_id' => $moderator->id], [
            'bio' => 'Moderator społeczności pytań i zadań.',
            'city' => 'Wrocław',
        ]);

        // 4. Korepetytorzy (uczniowie liceum / studenci, część korzysta też z funkcji ucznia)
        $tutorsData = [
            [
                'name' => 'Zuzanna Wiśniewska',
                'email' => 'zuzanna.korepetytor@korkioducznia.pl',
                'city' => 'Warszawa',
                'school_type' => 'Liceum ogólnokształcące',
                'grade_level' => 'Klasa 4 LO (Mat-Fiz)',
                'points' => 1480,
                'headline' => 'Finalistka Olimpiady Matematycznej • Matura rozszerzona bez stresu',
                'bio' => 'Uczę matematyki i fizyki tak, żeby wszystko miało logiczny sens, a nie było tylko wkuwaniem wzorów. Przerobiłam setki arkuszy CKE i pomogłam 30+ znajomym zdać maturę powyżej 85%.',
                'teaching_style' => 'Wspólne rozwiązywanie zadań krok po kroku na interaktywnej tablicy + autorskie notatki PDF.',
                'hourly_rate' => 65.00,
                'levels' => ['szkola_podstawowa', 'szkola_srednia', 'matura_rozszerzona'],
                'is_verified' => true,
                'rating_avg' => 4.95,
                'reviews_count' => 18,
                'lessons_completed' => 42,
                'subjects' => [
                    ['slug' => 'matematyka', 'level' => 'matura_rozszerzona', 'price' => 65],
                    ['slug' => 'fizyka', 'level' => 'szkola_srednia', 'price' => 70],
                ],
                'days' => [1, 3, 5, 6],
            ],
            [
                'name' => 'Jakub Mazur',
                'email' => 'jakub.korepetytor@korkioducznia.pl',
                'city' => 'Kraków',
                'school_type' => 'Technikum informatyczne',
                'grade_level' => 'Klasa 5 Technikum',
                'points' => 1290,
                'headline' => 'Python, C++, algorytmy i matura z informatyki od podstaw',
                'bio' => 'Programuję od 6 lat, pomagam zrozumieć pętle, rekurencję, SQL oraz zadania arkuszowe z informatyki i matematyki podstawowej.',
                'teaching_style' => 'Praktyczne kodowanie na żywo i mini-projekty po każdej lekcji.',
                'hourly_rate' => 60.00,
                'levels' => ['szkola_podstawowa', 'szkola_srednia', 'matura_rozszerzona'],
                'is_verified' => true,
                'rating_avg' => 4.90,
                'reviews_count' => 14,
                'lessons_completed' => 31,
                'subjects' => [
                    ['slug' => 'informatyka', 'level' => 'matura_rozszerzona', 'price' => 65],
                    ['slug' => 'matematyka', 'level' => 'szkola_srednia', 'price' => 55],
                ],
                'days' => [2, 4, 5, 7],
            ],
            [
                'name' => 'Julia Kaczmarek',
                'email' => 'julia.korepetytor@korkioducznia.pl',
                'city' => 'Poznań',
                'school_type' => 'Uczelnia wyższa',
                'grade_level' => '1 rok Medycyny',
                'points' => 1120,
                'headline' => 'Biologia i chemia pod maturę medyczną — 96% z obu przedmiotów',
                'bio' => 'Jako tegoroczna maturzystka doskonale wiem, pod jaki klucz oceniają egzaminatorzy CKE. Tłumaczę trudne mechanizmy prostym językiem.',
                'teaching_style' => 'Mapy myśli, analiza czasowników operacyjnych w zadaniach maturalnych.',
                'hourly_rate' => 75.00,
                'levels' => ['szkola_srednia', 'matura_rozszerzona'],
                'is_verified' => true,
                'rating_avg' => 5.00,
                'reviews_count' => 12,
                'lessons_completed' => 27,
                'subjects' => [
                    ['slug' => 'biologia', 'level' => 'matura_rozszerzona', 'price' => 75],
                    ['slug' => 'chemia', 'level' => 'matura_rozszerzona', 'price' => 75],
                ],
                'days' => [1, 2, 4, 6],
            ],
            [
                'name' => 'Oskar Lewandowski',
                'email' => 'oskar.korepetytor@korkioducznia.pl',
                'city' => 'Gdańsk',
                'school_type' => 'Liceum dwujęzyczne',
                'grade_level' => 'Klasa 3 LO (IB)',
                'points' => 940,
                'headline' => 'Certyfikat C2 Proficiency • Przełam barierę mówienia po angielsku',
                'bio' => 'Pomagam uczniom klas 7-8 i licealistom w konwersacjach, gramatyce, esejach i przygotowaniu do egzaminów Cambridge oraz matury.',
                'teaching_style' => 'Rozmowa 80% czasu lekcji + natychmiastowy feedback w notatkach.',
                'hourly_rate' => 55.00,
                'levels' => ['szkola_podstawowa', 'szkola_srednia', 'matura_podstawowa', 'matura_rozszerzona'],
                'is_verified' => true,
                'rating_avg' => 4.85,
                'reviews_count' => 9,
                'lessons_completed' => 22,
                'subjects' => [
                    ['slug' => 'angielski', 'level' => 'matura_rozszerzona', 'price' => 55],
                    ['slug' => 'historia', 'level' => 'szkola_srednia', 'price' => 50],
                ],
                'days' => [1, 3, 4, 6],
            ],
            [
                'name' => 'Wiktoria Szymańska',
                'email' => 'wiktoria.korepetytor@korkioducznia.pl',
                'city' => 'Łódź',
                'school_type' => 'Liceum ogólnokształcące',
                'grade_level' => 'Klasa 4 LO (Human)',
                'points' => 780,
                'headline' => 'Język polski i historia • Rozprawki, konteksty i matura ustna',
                'bio' => 'Pokażę Ci, jak pisać rozprawki na maksymalną liczbę punktów i nie gubić się w lekturach obowiązkowych.',
                'teaching_style' => 'Gotowe schematy argumentacji, wspólne planowanie wypracowań.',
                'hourly_rate' => 48.00,
                'levels' => ['szkola_podstawowa', 'szkola_srednia', 'matura_podstawowa'],
                'is_verified' => true,
                'rating_avg' => 4.80,
                'reviews_count' => 7,
                'lessons_completed' => 16,
                'subjects' => [
                    ['slug' => 'jezyk-polski', 'level' => 'matura_podstawowa', 'price' => 48],
                    ['slug' => 'historia', 'level' => 'szkola_podstawowa', 'price' => 45],
                ],
                'days' => [2, 3, 5],
            ],
            [
                'name' => 'Kacper Dąbrowski',
                'email' => 'kacper.korepetytor@korkioducznia.pl',
                'city' => 'Wrocław',
                'school_type' => 'Liceum ogólnokształcące',
                'grade_level' => 'Klasa 3 LO',
                'points' => 610,
                'headline' => 'Geografia i matematyka dla podstawówki i liceum w luźnej atmosferze',
                'bio' => 'Sam niedawno miałem trudności z funkcją kwadratową i mapami hipsometrycznymi — teraz tłumaczę je tak, by każdy zrozumiał za pierwszym razem.',
                'teaching_style' => 'Krótkie powtórki wizualne i dużo prostych przykładów z życia.',
                'hourly_rate' => 42.00,
                'levels' => ['szkola_podstawowa', 'szkola_srednia'],
                'is_verified' => false,
                'rating_avg' => 4.70,
                'reviews_count' => 4,
                'lessons_completed' => 10,
                'subjects' => [
                    ['slug' => 'geografia', 'level' => 'szkola_srednia', 'price' => 42],
                    ['slug' => 'matematyka', 'level' => 'szkola_podstawowa', 'price' => 40],
                ],
                'days' => [1, 4, 6, 7],
            ],
        ];

        foreach ($tutorsData as $t) {
            $user = User::updateOrCreate(
                ['email' => $t['email']],
                [
                    'name' => $t['name'],
                    'password' => Hash::make('Haslo123!'),
                    'email_verified_at' => now(),
                    'is_active' => true,
                    'can_learn' => true,
                    'can_teach' => true,
                    'points' => $t['points'],
                    'last_login_at' => now()->subHours(rand(1, 24)),
                ]
            );
            $user->roles()->sync([$tutorRole->id, $studentRole->id]);

            UserProfile::updateOrCreate(['user_id' => $user->id], [
                'bio' => $t['bio'],
                'tagline' => $t['headline'],
                'city' => $t['city'],
                'school_type' => $t['school_type'],
                'grade_level' => $t['grade_level'],
                'instagram_url' => $t['email'] === 'zuzanna.korepetytor@korkioducznia.pl' ? 'https://instagram.com/zuzanna.matma' : null,
                'youtube_url' => $t['email'] === 'jakub.korepetytor@korkioducznia.pl' ? 'https://youtube.com/@jakubkoduje' : null,
                'discord_handle' => 'uczen_'.explode('@', $t['email'])[0],
                'interests' => ['Matura 2027', 'Notatki PDF', 'Zadania CKE'],
                'accent_color' => $t['email'] === 'zuzanna.korepetytor@korkioducznia.pl' ? '#7C3AED' : '#2563EB',
                'activity_streak' => rand(4, 18),
            ]);

            $isPromoted = in_array($t['email'], ['zuzanna.korepetytor@korkioducznia.pl', 'jakub.korepetytor@korkioducznia.pl'], true);
            $tutorProfile = TutorProfile::updateOrCreate(['user_id' => $user->id], [
                'headline' => $t['headline'],
                'bio' => $t['bio'],
                'teaching_style' => $t['teaching_style'],
                'hourly_rate' => $t['hourly_rate'],
                'min_lesson_duration' => 45,
                'max_lesson_duration' => 120,
                'education_levels' => $t['levels'],
                'is_verified' => $t['is_verified'],
                'verification_status' => $t['is_verified'] ? 'verified' : 'pending',
                'verified_at' => $t['is_verified'] ? now()->subDays(14) : null,
                'verified_by' => $t['is_verified'] ? $superAdmin->id : null,
                'is_visible' => true,
                'is_accepting_students' => true,
                'is_promoted' => $isPromoted,
                'promotion_plan' => $isPromoted ? 'boost_14d' : null,
                'promoted_until' => $isPromoted ? now()->addDays(14) : null,
                'rating_avg' => $t['rating_avg'],
                'reviews_count' => $t['reviews_count'],
                'lessons_completed_count' => $t['lessons_completed'],
            ]);

            foreach ($t['subjects'] as $subjSpec) {
                $subject = $subjects->get($subjSpec['slug']);
                if ($subject) {
                    TutorSubject::updateOrCreate(
                        [
                            'tutor_profile_id' => $tutorProfile->id,
                            'subject_id' => $subject->id,
                            'level' => $subjSpec['level'],
                        ],
                        [
                            'price_per_hour' => $subjSpec['price'],
                            'description' => 'Indywidualne lekcje online 1-na-1 z tablicą i notatkami.',
                        ]
                    );
                }
            }

            foreach ($t['days'] as $dayOfWeek) {
                TutorAvailability::firstOrCreate(
                    [
                        'tutor_id' => $user->id,
                        'day_of_week' => $dayOfWeek,
                        'start_time' => '16:00:00',
                    ],
                    [
                        'end_time' => '20:00:00',
                        'is_recurring' => true,
                        'is_active' => true,
                    ]
                );
            }
        }

        // 5. Uczniowie (w tym uczeń niepełnoletni z weryfikacją zgody opiekuna)
        $studentsData = [
            [
                'name' => 'Michał Kowalczyk',
                'email' => 'michal.uczen@korkioducznia.pl',
                'city' => 'Warszawa',
                'school_type' => 'Liceum ogólnokształcące',
                'grade_level' => 'Klasa 3 LO',
                'is_minor' => true,
                'date_of_birth' => now()->subYears(17)->format('Y-m-d'),
                'guardian_consent_status' => 'approved',
                'guardian_email' => 'rodzic.kowalczyk@example.pl',
                'points' => 420,
            ],
            [
                'name' => 'Natalia Wójcik',
                'email' => 'natalia.uczen@korkioducznia.pl',
                'city' => 'Kraków',
                'school_type' => 'Szkoła podstawowa',
                'grade_level' => 'Klasa 8 SP',
                'is_minor' => true,
                'date_of_birth' => now()->subYears(14)->format('Y-m-d'),
                'guardian_consent_status' => 'pending',
                'guardian_email' => 'mama.wojcik@example.pl',
                'points' => 195,
            ],
            [
                'name' => 'Szymon Kamiński',
                'email' => 'szymon.uczen@korkioducznia.pl',
                'city' => 'Gdańsk',
                'school_type' => 'Technikum',
                'grade_level' => 'Klasa 4 Technikum',
                'is_minor' => false,
                'date_of_birth' => now()->subYears(19)->format('Y-m-d'),
                'guardian_consent_status' => 'not_required',
                'guardian_email' => null,
                'points' => 340,
            ],
            [
                'name' => 'Aleksandra Piotrowska',
                'email' => 'ola.uczen@korkioducznia.pl',
                'city' => 'Poznań',
                'school_type' => 'Liceum ogólnokształcące',
                'grade_level' => 'Klasa 2 LO',
                'is_minor' => true,
                'date_of_birth' => now()->subYears(16)->format('Y-m-d'),
                'guardian_consent_status' => 'approved',
                'guardian_email' => 'opiekun.piotrowska@example.pl',
                'points' => 270,
            ],
        ];

        foreach ($studentsData as $s) {
            $student = User::updateOrCreate(
                ['email' => $s['email']],
                [
                    'name' => $s['name'],
                    'password' => Hash::make('Haslo123!'),
                    'email_verified_at' => now(),
                    'is_active' => true,
                    'can_learn' => true,
                    'can_teach' => false,
                    'is_minor' => $s['is_minor'],
                    'date_of_birth' => $s['date_of_birth'],
                    'guardian_consent_status' => $s['guardian_consent_status'],
                    'guardian_email' => $s['guardian_email'],
                    'guardian_consented_at' => $s['guardian_consent_status'] === 'approved' ? now()->subDays(10) : null,
                    'points' => $s['points'],
                    'last_login_at' => now()->subHours(rand(1, 48)),
                ]
            );
            $student->roles()->sync([$studentRole->id]);

            UserProfile::updateOrCreate(['user_id' => $student->id], [
                'bio' => 'Przygotowuję się do sprawdzianów i egzaminów na KorkiOdUcznia.pl.',
                'city' => $s['city'],
                'school_type' => $s['school_type'],
                'grade_level' => $s['grade_level'],
                'activity_streak' => rand(2, 10),
            ]);
        }
    }
}
