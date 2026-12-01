<?php

namespace Database\Seeders;

use App\Models\AdminActivityLog;
use App\Models\Answer;
use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\ClassroomSession;
use App\Models\Comment;
use App\Models\Conversation;
use App\Models\Favorite;
use App\Models\Like;
use App\Models\Message;
use App\Models\PlatformNotification;
use App\Models\Question;
use App\Models\Report;
use App\Models\Review;
use App\Models\Subject;
use App\Models\User;
use App\Models\UserActivityLog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class MarketplaceActivitySeeder extends Seeder
{
    public function run(): void
    {
        if (Booking::query()->exists()) {
            return;
        }

        $superAdmin = User::where('email', 'admin@korkioducznia.pl')->firstOrFail();
        $michal = User::where('email', 'michal.uczen@korkioducznia.pl')->firstOrFail();
        $szymon = User::where('email', 'szymon.uczen@korkioducznia.pl')->firstOrFail();
        $ola = User::where('email', 'ola.uczen@korkioducznia.pl')->firstOrFail();

        $zuzanna = User::where('email', 'zuzanna.korepetytor@korkioducznia.pl')->firstOrFail();
        $jakub = User::where('email', 'jakub.korepetytor@korkioducznia.pl')->firstOrFail();
        $julia = User::where('email', 'julia.korepetytor@korkioducznia.pl')->firstOrFail();
        $oskar = User::where('email', 'oskar.korepetytor@korkioducznia.pl')->firstOrFail();

        $math = Subject::where('slug', 'matematyka')->firstOrFail();
        $cs = Subject::where('slug', 'informatyka')->firstOrFail();
        $bio = Subject::where('slug', 'biologia')->firstOrFail();
        $eng = Subject::where('slug', 'angielski')->firstOrFail();
        $phys = Subject::where('slug', 'fizyka')->firstOrFail();

        // 1. Rezerwacje o różnych statusach
        $confirmedBooking = Booking::create([
            'booking_code' => 'KOU-2026-1001',
            'student_id' => $michal->id,
            'tutor_id' => $zuzanna->id,
            'subject_id' => $math->id,
            'scheduled_start_at' => now()->addDays(1)->setTime(17, 0),
            'scheduled_end_at' => now()->addDays(1)->setTime(18, 0),
            'duration_minutes' => 60,
            'hourly_rate_snapshot' => 65.00,
            'total_price_snapshot' => 65.00,
            'status' => Booking::STATUS_CONFIRMED,
            'topic' => 'Funkcja kwadratowa i parametry — zadania maturalne',
            'student_notes' => 'Mam 4 zadania ze zbioru Kiełbasy, z którymi się zatrzymałem.',
            'classroom_token' => Str::random(32),
            'confirmed_at' => now()->subHours(5),
        ]);
        BookingStatusHistory::create([
            'booking_id' => $confirmedBooking->id,
            'from_status' => null,
            'to_status' => Booking::STATUS_PENDING,
            'changed_by' => $michal->id,
            'note' => 'Utworzono rezerwację lekcji.',
            'created_at' => now()->subHours(8),
        ]);
        BookingStatusHistory::create([
            'booking_id' => $confirmedBooking->id,
            'from_status' => Booking::STATUS_PENDING,
            'to_status' => Booking::STATUS_CONFIRMED,
            'changed_by' => $zuzanna->id,
            'note' => 'Korepetytorka potwierdziła termin.',
            'created_at' => now()->subHours(5),
        ]);
        ClassroomSession::create([
            'booking_id' => $confirmedBooking->id,
            'shared_notes' => "Plan lekcji:\n1. Omówienie delty z parametrem\n2. Warunki Viète'a\n3. Zadania z arkuszy CKE",
            'webrtc_provider' => 'standby',
            'recording_enabled' => false,
        ]);

        $pendingBooking = Booking::create([
            'booking_code' => 'KOU-2026-1002',
            'student_id' => $michal->id,
            'tutor_id' => $jakub->id,
            'subject_id' => $cs->id,
            'scheduled_start_at' => now()->addDays(3)->setTime(18, 0),
            'scheduled_end_at' => now()->addDays(3)->setTime(19, 30),
            'duration_minutes' => 90,
            'hourly_rate_snapshot' => 65.00,
            'total_price_snapshot' => 97.50,
            'status' => Booking::STATUS_PENDING,
            'topic' => 'Rekurencja i algorytmy sortowania w Pythonie',
            'student_notes' => 'Potrzebuję przygotowania do kartkówki z algorytmiki.',
            'classroom_token' => Str::random(32),
        ]);
        BookingStatusHistory::create([
            'booking_id' => $pendingBooking->id,
            'from_status' => null,
            'to_status' => Booking::STATUS_PENDING,
            'changed_by' => $michal->id,
            'note' => 'Oczekuje na potwierdzenie korepetytora.',
            'created_at' => now()->subHours(2),
        ]);

        $completedBooking = Booking::create([
            'booking_code' => 'KOU-2026-0994',
            'student_id' => $michal->id,
            'tutor_id' => $zuzanna->id,
            'subject_id' => $math->id,
            'scheduled_start_at' => now()->subDays(4)->setTime(17, 0),
            'scheduled_end_at' => now()->subDays(4)->setTime(18, 0),
            'duration_minutes' => 60,
            'hourly_rate_snapshot' => 65.00,
            'total_price_snapshot' => 65.00,
            'status' => Booking::STATUS_COMPLETED,
            'topic' => 'Ciągi arytmetyczne i geometryczne',
            'classroom_token' => Str::random(32),
            'confirmed_at' => now()->subDays(6),
            'completed_at' => now()->subDays(4)->setTime(18, 0),
        ]);
        BookingStatusHistory::create([
            'booking_id' => $completedBooking->id,
            'from_status' => Booking::STATUS_CONFIRMED,
            'to_status' => Booking::STATUS_COMPLETED,
            'changed_by' => $zuzanna->id,
            'note' => 'Lekcja zakończona pomyślnie.',
            'created_at' => now()->subDays(4)->setTime(18, 5),
        ]);

        Review::create([
            'booking_id' => $completedBooking->id,
            'student_id' => $michal->id,
            'tutor_id' => $zuzanna->id,
            'rating' => 5,
            'comment' => 'Genialne tłumaczenie! W 60 minut zrozumiałem ciągi lepiej niż przez cały miesiąc w szkole.',
            'tutor_reply' => 'Super robota Michał, widzimy się na kolejnej lekcji z funkcji kwadratowej!',
            'tutor_replied_at' => now()->subDays(3),
            'is_visible' => true,
        ]);

        $completedBooking2 = Booking::create([
            'booking_code' => 'KOU-2026-0991',
            'student_id' => $ola->id,
            'tutor_id' => $julia->id,
            'subject_id' => $bio->id,
            'scheduled_start_at' => now()->subDays(6)->setTime(16, 0),
            'scheduled_end_at' => now()->subDays(6)->setTime(17, 0),
            'duration_minutes' => 60,
            'hourly_rate_snapshot' => 75.00,
            'total_price_snapshot' => 75.00,
            'status' => Booking::STATUS_COMPLETED,
            'topic' => 'Genetyka molekularna i krzyżówki genetyczne',
            'classroom_token' => Str::random(32),
            'confirmed_at' => now()->subDays(8),
            'completed_at' => now()->subDays(6)->setTime(17, 0),
        ]);
        Review::create([
            'booking_id' => $completedBooking2->id,
            'student_id' => $ola->id,
            'tutor_id' => $julia->id,
            'rating' => 5,
            'comment' => 'Julia ma ogromną wiedzę i świetnie tłumaczy pod klucz maturalny CKE.',
            'is_visible' => true,
        ]);

        $cancelledBooking = Booking::create([
            'booking_code' => 'KOU-2026-0988',
            'student_id' => $szymon->id,
            'tutor_id' => $oskar->id,
            'subject_id' => $eng->id,
            'scheduled_start_at' => now()->subDays(2)->setTime(19, 0),
            'scheduled_end_at' => now()->subDays(2)->setTime(20, 0),
            'duration_minutes' => 60,
            'hourly_rate_snapshot' => 55.00,
            'total_price_snapshot' => 55.00,
            'status' => Booking::STATUS_CANCELLED,
            'topic' => 'Przygotowanie do matury ustnej — opis obrazka',
            'cancellation_reason' => 'Wypadł mi niespodziewany wyjazd rodzinny, umówimy nowy termin.',
            'cancelled_by' => $szymon->id,
            'cancelled_at' => now()->subDays(3),
            'classroom_token' => Str::random(32),
        ]);
        BookingStatusHistory::create([
            'booking_id' => $cancelledBooking->id,
            'from_status' => Booking::STATUS_CONFIRMED,
            'to_status' => Booking::STATUS_CANCELLED,
            'changed_by' => $szymon->id,
            'note' => 'Anulowano przez ucznia z 24-godzinnym wyprzedzeniem.',
            'created_at' => now()->subDays(3),
        ]);

        // Ulubieni korepetytorzy
        Favorite::firstOrCreate(['user_id' => $michal->id, 'tutor_id' => $zuzanna->id]);
        Favorite::firstOrCreate(['user_id' => $michal->id, 'tutor_id' => $jakub->id]);
        Favorite::firstOrCreate(['user_id' => $ola->id, 'tutor_id' => $julia->id]);

        // 2. Prywatne wiadomości
        $conv1 = Conversation::between($michal->id, $zuzanna->id, $confirmedBooking->id);
        Message::create([
            'conversation_id' => $conv1->id,
            'sender_id' => $michal->id,
            'body' => 'Cześć Zuzanna! Czy mogę wysłać przed jutrzejszą lekcją 2 zadania z parametrem m?',
            'read_at' => now()->subHours(4),
            'created_at' => now()->subHours(5),
        ]);
        Message::create([
            'conversation_id' => $conv1->id,
            'sender_id' => $zuzanna->id,
            'body' => 'Jasne! Wrzuć śmiało treść albo zdjęcie tutaj, przygotuję tablicę przed naszą lekcją o 17:00.',
            'read_at' => null,
            'created_at' => now()->subHours(3),
        ]);
        $conv1->update(['last_message_at' => now()->subHours(3)]);

        $conv2 = Conversation::between($michal->id, $jakub->id, $pendingBooking->id);
        Message::create([
            'conversation_id' => $conv2->id,
            'sender_id' => $michal->id,
            'body' => 'Hej Jakub, zarezerwowałem lekcję z Pythona na za 3 dni. Daj znać czy pasuje godzina 18:00!',
            'read_at' => null,
            'created_at' => now()->subHour(),
        ]);
        $conv2->update(['last_message_at' => now()->subHour()]);

        // 3. Społeczność Q&A
        $q1 = Question::create([
            'user_id' => $michal->id,
            'subject_id' => $math->id,
            'title' => 'Kiedy we wzorach Viète’a trzeba sprawdzić warunek delta >= 0?',
            'slug' => 'kiedy-we-wzorach-vieta-trzeba-sprawdzic-warunek-delta',
            'body' => "Często w zadaniach z parametrem m rozwiązuję równanie z użyciem x1 + x2 oraz x1 * x2, ale gubię 1 punkt na maturze za brak warunku na deltę. Czy przy zadaniu 'dla jakich wartości parametru m równanie ma dwa różne rozwiązania...' zawsze musi być delta > 0?",
            'grade_level' => 'Liceum / Matura',
            'status' => 'solved',
            'views_count' => 84,
            'answers_count' => 2,
            'is_pinned' => true,
        ]);

        $a1 = Answer::create([
            'question_id' => $q1->id,
            'user_id' => $zuzanna->id,
            'body' => "Tak! Wzory Viète'a działają tylko wtedy, gdy pierwiastki rzeczywiście istnieją w zbiorze liczb rzeczywistych.\n\n1. Jeśli w treści jest „dwa różne rozwiązania” → `a != 0` oraz `Δ > 0`.\n2. Jeśli „dwa rozwiązania” (bez słowa różne) → `a != 0` oraz `Δ >= 0`.\n\nDopiero po spełnieniu tych dwóch warunków rozpisujesz warunek ze wzorów Viète'a i bierzesz część wspólną przedziałów!",
            'is_accepted' => true,
            'likes_count' => 14,
        ]);
        $q1->update(['best_answer_id' => $a1->id]);

        Answer::create([
            'question_id' => $q1->id,
            'user_id' => $jakub->id,
            'body' => 'Dodam jeszcze mały trik: zawsze zapisuj dziedzinę parametru na samej górze rozwiązania w ramce, żeby na koniec pamiętać o części wspólnej.',
            'is_accepted' => false,
            'likes_count' => 5,
        ]);

        Comment::create([
            'commentable_type' => Answer::class,
            'commentable_id' => $a1->id,
            'user_id' => $michal->id,
            'body' => 'Dzięki! Teraz rozumiem dlaczego przy „różnych” jest ostro większe od zera.',
        ]);

        Like::create([
            'user_id' => $michal->id,
            'likeable_type' => Answer::class,
            'likeable_id' => $a1->id,
        ]);

        $q2 = Question::create([
            'user_id' => $szymon->id,
            'subject_id' => $cs->id,
            'title' => 'Jak zoptymalizować sprawdzanie liczb pierwszych w Pythonie pod maturę?',
            'slug' => 'jak-zoptymalizowac-sprawdzanie-liczb-pierwszych-w-pythonie',
            'body' => 'Napisałem pętlę od 2 do n-1, ale dla dużego pliku danych z arkusza program wykonuje się za wolno. Jak najlepiej to przyspieszyć?',
            'grade_level' => 'Matura rozszerzona',
            'status' => 'open',
            'views_count' => 51,
            'answers_count' => 1,
        ]);

        Answer::create([
            'question_id' => $q2->id,
            'user_id' => $jakub->id,
            'body' => 'Wystarczy sprawdzać dzielniki tylko do `int(n ** 0.5) + 1`, a dla wielu zapytań naraz użyć Sita Eratostenesa. Złożoność spada z O(n) do O(√n)!',
            'is_accepted' => false,
            'likes_count' => 7,
        ]);

        Question::create([
            'user_id' => $ola->id,
            'subject_id' => $phys->id,
            'title' => 'Różnica między pracą siły ciężkości a zmianą energii potencjalnej',
            'slug' => 'roznica-miedzy-praca-sily-ciezkosci-a-energia-potencjalna',
            'body' => 'Kiedy we wzorze pojawia się minus przy obliczaniu pracy siły grawitacji podczas podnoszenia ciała do góry?',
            'grade_level' => 'Liceum',
            'status' => 'open',
            'views_count' => 29,
            'answers_count' => 0,
        ]);

        // 4. Powiadomienia
        PlatformNotification::create([
            'user_id' => $michal->id,
            'type' => 'booking_confirmed',
            'title' => 'Lekcja potwierdzona!',
            'body' => 'Zuzanna Wiśniewska potwierdziła lekcję z Matematyki na jutro o 17:00.',
            'action_url' => '/student/lessons',
        ]);
        PlatformNotification::create([
            'user_id' => $zuzanna->id,
            'type' => 'new_review',
            'title' => 'Otrzymałeś nową opinię 5/5',
            'body' => 'Michał Kowalczyk ocenił lekcję z Matematyki na 5 gwiazdek.',
            'action_url' => '/tutor/reviews',
        ]);

        // 5. Zgłoszenie do moderacji i logi aktywności
        Report::create([
            'reporter_id' => $ola->id,
            'reportable_type' => Question::class,
            'reportable_id' => $q2->id,
            'reason' => 'Prośba o weryfikację tagu przedmiotu',
            'details' => 'Wszystko OK merytorycznie, testowe zgłoszenie do kolejki moderatorskiej.',
            'status' => Report::STATUS_PENDING,
        ]);

        UserActivityLog::create([
            'user_id' => $michal->id,
            'action' => 'booking.created',
            'description' => 'Zarezerwowano lekcję z Matematyki u Zuzanny Wiśniewskiej.',
            'created_at' => now()->subHours(8),
        ]);

        AdminActivityLog::create([
            'actor_id' => $superAdmin->id,
            'action' => 'tutor.verified',
            'target_type' => User::class,
            'target_id' => $zuzanna->id,
            'description' => 'Zweryfikowano profil korepetytora: Zuzanna Wiśniewska.',
            'ip_address' => '127.0.0.1',
            'created_at' => now()->subDays(2),
        ]);
    }
}
