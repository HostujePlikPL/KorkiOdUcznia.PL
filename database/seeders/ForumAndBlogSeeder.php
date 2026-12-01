<?php

namespace Database\Seeders;

use App\Models\BlogPost;
use App\Models\Comment;
use App\Models\ForumPost;
use App\Models\ForumTopic;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Seeder;

class ForumAndBlogSeeder extends Seeder
{
    public function run(): void
    {
        if (BlogPost::query()->exists() || ForumTopic::query()->exists()) {
            return;
        }

        $zuzanna = User::where('email', 'zuzanna.korepetytor@korkioducznia.pl')->first();
        $jakub = User::where('email', 'jakub.korepetytor@korkioducznia.pl')->first();
        $julia = User::where('email', 'julia.korepetytor@korkioducznia.pl')->first();
        $wiktoria = User::where('email', 'wiktoria.korepetytor@korkioducznia.pl')->first();
        $michal = User::where('email', 'michal.uczen@korkioducznia.pl')->first();

        if (! $zuzanna || ! $jakub || ! $julia || ! $wiktoria || ! $michal) {
            return;
        }

        $math = Subject::where('slug', 'matematyka')->firstOrFail();
        $cs = Subject::where('slug', 'informatyka')->firstOrFail();
        $bio = Subject::where('slug', 'biologia')->firstOrFail();
        $pol = Subject::where('slug', 'jezyk-polski')->firstOrFail();

        $b1 = BlogPost::create([
            'user_id' => $zuzanna->id,
            'subject_id' => $math->id,
            'title' => 'Funkcja kwadratowa i parametry — jak nigdy nie zgubić punktów na maturze',
            'slug' => 'funkcja-kwadratowa-i-parametry-jak-nie-zgubic-punktow',
            'excerpt' => 'Kompletny schemat rozwiązywania zadań z parametrem m: kiedy sprawdzamy deltę, kiedy a != 0 i jak łączyć warunki wzorami Viète’a.',
            'content' => "## Od czego zacząć każde zadanie z parametrem?\nZanim zapiszesz wzory Viète'a, zatrzymaj się na 10 sekund i wypisz trzy warunki brzegowe. To właśnie przez ich brak maturzyści tracą najczęściej 1 lub 2 punkty.\n\n## Krok 1: Sprawdź współczynnik przy x²\nJeśli w treści pojawia się informacja o dwóch pierwiastkach lub funkcji kwadratowej, współczynnik `a` nie może być zerem! Zapisz warunek `a != 0` w ramce na samej górze rozwiązania.\n\n## Krok 2: Wyróżnik (Delta)\nDla dwóch różnych rozwiązań: `Δ > 0`. Dla dwóch rozwiązań (niekoniecznie różnych): `Δ >= 0`.\n\n## Krok 3: Wzory Viète'a i część wspólna\n```python\n# Szybkie przypomnienie:\nx1 + x2 = -b / a\nx1 * x2 = c / a\n```\nNa końcu narysuj oś liczbową i zaznacz część wspólną wszystkich warunków.",
            'difficulty_level' => 'rozszerzony',
            'reading_time_minutes' => 5,
            'tags' => ['matura', 'funkcja-kwadratowa', 'parametr'],
            'views_count' => 142,
            'likes_count' => 19,
            'comments_count' => 1,
            'is_featured' => true,
            'status' => 'published',
        ]);

        Comment::create([
            'commentable_type' => BlogPost::class,
            'commentable_id' => $b1->id,
            'user_id' => $michal->id,
            'body' => 'Świetna checklista! Właśnie na tym warunku `a != 0` ostatnio straciłem punkt na próbnej.',
        ]);

        BlogPost::create([
            'user_id' => $jakub->id,
            'subject_id' => $cs->id,
            'title' => 'Rekurencja w Pythonie zrozumiana na 3 prostych przykładach',
            'slug' => 'rekurencja-w-pythonie-na-3-prostych-przykladach',
            'excerpt' => 'Czym jest warunek stopu, jak działa stos wywołań i kiedy lepiej zamienić rekurencję na pętlę iteracyjną.',
            'content' => "## Czym właściwie jest rekurencja?\nRekurencja polega na tym, że funkcja wywołuje samą siebie dla mniejszego podproblemu — aż do momentu, gdy trafi na najprostszy przypadek bazowy.\n\n## Przykład 1: Silnia (n!)\n```python\ndef silnia(n):\n    if n <= 1:\n        return 1\n    return n * silnia(n - 1)\n```\nZauważ warunek `if n <= 1: return 1` — bez niego program wpadłby w nieskończoną pętlę wywołań i rzucił `RecursionError`.\n\n## Wskazówka maturalna\nPrzy ciągu Fibonacciego zwykła rekurencja ma złożoność wykładniczą. Na maturze zawsze używaj wersji iteracyjnej lub zapamiętywania (`@lru_cache`).",
            'difficulty_level' => 'sredni',
            'reading_time_minutes' => 4,
            'tags' => ['python', 'algorytmy', 'matura-informatyka'],
            'views_count' => 98,
            'likes_count' => 15,
            'comments_count' => 0,
            'is_featured' => true,
            'status' => 'published',
        ]);

        BlogPost::create([
            'user_id' => $wiktoria->id,
            'subject_id' => $pol->id,
            'title' => 'Jak napisać rozprawkę maturalną zgodnie z kluczem CKE',
            'slug' => 'jak-napisac-rozprawke-maturalna-zgodnie-z-kluczem',
            'excerpt' => 'Gotowa struktura wstępu, akapitu argumentacyjnego oraz poprawne wprowadzanie kontekstów literackich i historycznych.',
            'content' => "## Budowa akapitu argumentacyjnego\nKażdy akapit w rozwinięciu powinien składać się z 4 elementów: tezy cząstkowej, przykładu z lektury obowiązkowej, głębokiej analizy (dlaczego bohater tak postąpił?) oraz kontekstu.\n\n## Czym jest dobry kontekst?\nKontekst nie jest streszczeniem drugiej książki! To krótkie nawiązanie do epoki, biografii, filozofii lub innego utworu, które wzmacnia Twój argument.",
            'difficulty_level' => 'podstawowy',
            'reading_time_minutes' => 6,
            'tags' => ['rozprawka', 'jezyk-polski', 'matura'],
            'views_count' => 87,
            'likes_count' => 11,
            'comments_count' => 0,
            'is_featured' => false,
            'status' => 'published',
        ]);

        BlogPost::create([
            'user_id' => $julia->id,
            'subject_id' => $bio->id,
            'title' => 'Transkrypcja i translacja DNA krok po kroku pod maturę medyczną',
            'slug' => 'transkrypcja-i-translacja-dna-krok-po-kroku',
            'excerpt' => 'Kierunki nici 3’->5’ i 5’->3’, rola polimerazy RNA, rybosomów oraz jak unikać pułapek w zadaniach z tabelą kodonów.',
            'content' => "## Kierunkowość nici — absolutna podstawa\nPolimeraza RNA zawsze dobudowuje nowe nukleotydy do końca 3', co oznacza, że syntetyzuje nić mRNA w kierunku od 5' do 3'. Nić matrycowa DNA jest więc odczytywana od 3' do 5'.\n\n## Pułapka z tyminą i uracylem\nPamiętaj, że w mRNA zamiast tyminy (T) występuje uracyl (U). W zadaniach CKE często proszą o podanie sekwencji antykodonu tRNA — nie pomyl go z kodonem mRNA!",
            'difficulty_level' => 'rozszerzony',
            'reading_time_minutes' => 5,
            'tags' => ['biologia', 'genetyka', 'medycyna'],
            'views_count' => 76,
            'likes_count' => 12,
            'comments_count' => 0,
            'is_featured' => false,
            'status' => 'published',
        ]);

        // Wątki na forum
        $t1 = ForumTopic::create([
            'user_id' => $zuzanna->id,
            'subject_id' => $math->id,
            'category' => 'matura_egzaminy',
            'title' => 'Jak zaplanować powtórki do matury z matematyki od zera w 3 miesiące?',
            'slug' => 'jak-zaplanowac-powtorki-do-matury-z-matematyki',
            'body' => "Cześć! Wielu uczniów pyta mnie w jakiej kolejności przerabiać działy przed maturą.\n\nMoja propozycja kolejności:\n1. Liczby rzeczywiste, logarytmy, procenty\n2. Funkcja liniowa i kwadratowa\n3. Ciągi + trygonometria\n4. Planimetria i stereometria\n5. Kombinatoryka i prawdopodobieństwo\n\nDajcie znać jakie działy sprawiają Wam najwięcej problemu!",
            'views_count' => 114,
            'replies_count' => 2,
            'likes_count' => 9,
            'is_pinned' => true,
            'status' => 'open',
            'last_activity_at' => now()->subHours(2),
        ]);

        ForumPost::create([
            'forum_topic_id' => $t1->id,
            'user_id' => $michal->id,
            'body' => 'Dla mnie najtrudniejsza jest stereometria i wyobrażenie sobie kątów między ścianami w ostrosłupach. Macie na to jakieś patenty?',
        ]);
        ForumPost::create([
            'forum_topic_id' => $t1->id,
            'user_id' => $jakub->id,
            'body' => 'Zawsze przerysowuj osobno przekrój w 2D (np. sam trójkąt z wysokością ściany bocznej i wysokością ostrosłupa) — od razu widać twierdzenie Pitagorasa!',
        ]);

        ForumTopic::create([
            'user_id' => $jakub->id,
            'subject_id' => $cs->id,
            'category' => 'notatki_materialy',
            'title' => 'Darmowe zbiory zadań algorytmicznych i arkusze z informatyki',
            'slug' => 'darmowe-zbiory-zadan-algorytmicznych-informatyka',
            'body' => 'Zbierzmy w jednym wątku polecane zbiory zadań i strony z algorytmami dla klas maturalnych. Ze swojej strony bardzo polecam przerabianie zadań z poprzednich arkuszy majowych oraz prostych problemów na Szkopule.',
            'views_count' => 63,
            'replies_count' => 0,
            'likes_count' => 6,
            'status' => 'open',
            'last_activity_at' => now()->subHours(6),
        ]);

        ForumTopic::create([
            'user_id' => $michal->id,
            'subject_id' => null,
            'category' => 'metody_nauki',
            'title' => 'Pomodoro 25/5 czy bloki 50/10 — co lepiej działa u Was przy nauce do sprawdzianów?',
            'slug' => 'pomodoro-czy-bloki-50-10-co-lepiej-dziala',
            'body' => 'Próbowałem klasycznego Pomodoro (25 minut nauki, 5 minut przerwy), ale przy zadaniach z matmy 25 minut mija za szybko. Jakie techniki koncentracji stosujecie?',
            'views_count' => 45,
            'replies_count' => 0,
            'likes_count' => 4,
            'status' => 'open',
            'last_activity_at' => now()->subDay(),
        ]);
    }
}
