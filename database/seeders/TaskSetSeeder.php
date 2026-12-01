<?php

namespace Database\Seeders;

use App\Models\Subject;
use App\Models\TaskSet;
use Illuminate\Database\Seeder;

class TaskSetSeeder extends Seeder
{
    public function run(): void
    {
        $subjects = Subject::all()->keyBy('slug');

        $sets = [
            [
                'subject_slug' => 'matematyka',
                'title' => 'Funkcja kwadratowa — pewniaki maturalne CKE',
                'level' => 'matura_podstawowa',
                'category' => 'Algebra i funkcje',
                'description' => 'Zestaw 4 kluczowych zadań z delty, postaci kanonicznej oraz wyznaczania najmniejszej i największej wartości w przedziale.',
                'tasks' => [
                    [
                        'id' => 'mk-1',
                        'title' => 'Zadanie 1: Miejsca zerowe i postać iloczynowa',
                        'content' => 'Wyznacz miejsca zerowe funkcji f(x) = 2x^2 - 7x + 3 oraz zapisz ją w postaci iloczynowej i kanonicznej.',
                        'hint' => 'Oblicz wyróżnik Δ = b^2 - 4ac, a potem p = -b/(2a) i q = -Δ/(4a).',
                        'answer' => 'x1 = 1/2, x2 = 3; f(x) = 2(x - 1/2)(x - 3); W = (7/4, -25/8)',
                        'difficulty' => 'latwe',
                    ],
                    [
                        'id' => 'mk-2',
                        'title' => 'Zadanie 2: Nierówność kwadratowa',
                        'content' => 'Rozwiąż nierówność: -x^2 + 4x + 5 >= 0. Zapisz wynik w postaci przedziału.',
                        'hint' => 'Znajdź pierwiastki trójmianu i naszkicuj parabolę z ramionami skierowanymi w dół.',
                        'answer' => 'x ∈ [-1, 5]',
                        'difficulty' => 'latwe',
                    ],
                    [
                        'id' => 'mk-3',
                        'title' => 'Zadanie 3: Wartość największa w przedziale domkniętym',
                        'content' => 'Wyznacz najmniejszą i największą wartość funkcji f(x) = x^2 - 6x + 11 w przedziale [1, 4].',
                        'hint' => 'Sprawdź, czy odcięta wierzchołka p = 3 należy do przedziału [1, 4], i policz f(1), f(3), f(4).',
                        'answer' => 'f_min = f(3) = 2, f_max = f(1) = 6',
                        'difficulty' => 'srednie',
                    ],
                    [
                        'id' => 'mk-4',
                        'title' => 'Zadanie 4: Parametr m i dwa różne rozwiązania',
                        'content' => 'Dla jakich wartości parametru m równanie x^2 + (m - 2)x + 4 = 0 ma dwa różne pierwiastki rzeczywiste?',
                        'hint' => 'Warunek na dwa różne rozwiązania: Δ > 0.',
                        'answer' => 'm ∈ (-∞, -2) ∪ (6, +∞)',
                        'difficulty' => 'trudne',
                    ],
                ],
            ],
            [
                'subject_slug' => 'matematyka',
                'title' => 'Logarytmy i potęgi — szybka powtórka przed kartkówką',
                'level' => 'szkola_srednia',
                'category' => 'Liczby rzeczywiste',
                'description' => 'Ćwiczenia na własności logarytmów, zamianę podstawy i działania na potęgach o wykładniku wymiernym.',
                'tasks' => [
                    [
                        'id' => 'ml-1',
                        'title' => 'Zadanie 1: Suma i różnica logarytmów',
                        'content' => 'Oblicz wartość wyrażenia: log_2(12) + log_2(1/3) - log_2(1/2).',
                        'hint' => 'Skorzystaj ze wzorów: log_a(b) + log_a(c) = log_a(b·c) oraz log_a(b) - log_a(c) = log_a(b/c).',
                        'answer' => 'log_2((12 · 1/3) / (1/2)) = log_2(8) = 3',
                        'difficulty' => 'latwe',
                    ],
                    [
                        'id' => 'ml-2',
                        'title' => 'Zadanie 2: Równanie z definicji logarytmu',
                        'content' => 'Rozwiąż równanie log_3(2x - 5) = 2 pamiętając o dziedzinie.',
                        'hint' => 'Najpierw zapisz założenie: 2x - 5 > 0, następnie 2x - 5 = 3^2.',
                        'answer' => 'x = 7',
                        'difficulty' => 'srednie',
                    ],
                ],
            ],
            [
                'subject_slug' => 'fizyka',
                'title' => 'Kinematyka i dynamika Newtona — zadania rachunkowe',
                'level' => 'szkola_srednia',
                'category' => 'Mechanika',
                'description' => 'Zadania z ruchu jednostajnie przyspieszonego, II zasady dynamiki i tarcia.',
                'tasks' => [
                    [
                        'id' => 'fz-1',
                        'title' => 'Zadanie 1: Droga hamowania samochodu',
                        'content' => 'Samochód jadący z prędkością v = 72 km/h rozpoczyna hamowanie z opóźnieniem a = 4 m/s^2. Oblicz czas hamowania i drogę przebytą do zatrzymania.',
                        'hint' => 'Zamień 72 km/h na m/s (podziel przez 3,6), potem użyj t = v/a oraz s = v*t - a*t^2/2.',
                        'answer' => 'v = 20 m/s, t = 5 s, s = 50 m',
                        'difficulty' => 'latwe',
                    ],
                    [
                        'id' => 'fz-2',
                        'title' => 'Zadanie 2: Równia pochyła z tarciem',
                        'content' => 'Klocek o masie m = 2 kg zsuwa się z równi pochyłej o kącie nachylenia 30°. Współczynnik tarcia f = 0,2. Oblicz przyspieszenie klocka (g = 10 m/s^2).',
                        'hint' => 'Rozłóż ciężar na składową zsuwającą mg·sin(30°) i nacisk mg·cos(30°).',
                        'answer' => 'a = g(sin30° - f·cos30°) ≈ 3,27 m/s^2',
                        'difficulty' => 'trudne',
                    ],
                ],
            ],
            [
                'subject_slug' => 'informatyka',
                'title' => 'Algorytmika i Python — zadania z list i złożoności',
                'level' => 'matura_rozszerzona',
                'category' => 'Programowanie',
                'description' => 'Klasyczne algorytmy na liczbach i tablicach przydatne na maturze z informatyki.',
                'tasks' => [
                    [
                        'id' => 'in-1',
                        'title' => 'Zadanie 1: Najdłuższy spójny podciąg rosnący',
                        'content' => 'Napisz funkcję w Pythonie, która dla listy liczb całkowitych zwróci długość najdłuższego spójnego podciągu rosnącego w czasie O(n).',
                        'hint' => 'Użyj dwóch liczników: cur_len oraz max_len i pojedynczej pętli od i = 1 do n-1.',
                        'answer' => 'Iteracja liniowa z resetem cur_len = 1 gdy A[i] <= A[i-1].',
                        'difficulty' => 'srednie',
                    ],
                    [
                        'id' => 'in-2',
                        'title' => 'Zadanie 2: Sprawdzanie liczby pierwszej i sito',
                        'content' => 'Zaimplementuj funkcję is_prime(n) działającą w O(sqrt(n)) oraz wypisz wszystkie liczby bliźniacze mniejsze od 100.',
                        'hint' => 'Sprawdzaj dzielniki tylko do int(n**0.5) + 1.',
                        'answer' => '(3,5), (5,7), (11,13), (17,19), (29,31), (41,43), (59,61), (71,73)',
                        'difficulty' => 'latwe',
                    ],
                ],
            ],
            [
                'subject_slug' => 'angielski',
                'title' => 'Czasy teraźniejsze i przeszłe + Speaking maturalny',
                'level' => 'matura_podstawowa',
                'category' => 'Gramatyka i mówienie',
                'description' => 'Zestaw transformacji gramatycznych (Present Perfect vs Past Simple) oraz temat do rozmowy ustnej.',
                'tasks' => [
                    [
                        'id' => 'en-1',
                        'title' => 'Task 1: Present Perfect vs Past Simple',
                        'content' => 'Uzupełnij zdania odpowiednią formą czasownika:\n1) I ____ (never / be) to London, but I ____ (visit) Berlin last summer.\n2) She ____ (live) here since 2021.',
                        'hint' => '"Last summer" wymaga Past Simple, a "never" i "since" łączą się z Present Perfect.',
                        'answer' => '1) have never been / visited; 2) has lived',
                        'difficulty' => 'latwe',
                    ],
                    [
                        'id' => 'en-2',
                        'title' => 'Task 2: Matura Oral — Opis obrazka i 3 pytania',
                        'content' => 'Opisz sytuację, w której uczniowie uczą się razem online, i odpowiedz: Why do some students prefer peer tutoring?',
                        'hint' => 'Użyj Present Continuous do opisu czynności na zdjęciu oraz struktur: In my opinion / Firstly / Another advantage is...',
                        'answer' => 'Wypowiedź ustna oceniana przez korepetytora na żywo.',
                        'difficulty' => 'srednie',
                    ],
                ],
            ],
        ];

        foreach ($sets as $set) {
            $subject = $subjects->get($set['subject_slug']);
            TaskSet::updateOrCreate(
                ['title' => $set['title']],
                [
                    'subject_id' => $subject?->id,
                    'title' => $set['title'],
                    'level' => $set['level'],
                    'category' => $set['category'],
                    'description' => $set['description'],
                    'tasks' => $set['tasks'],
                    'is_public' => true,
                ]
            );
        }
    }
}
