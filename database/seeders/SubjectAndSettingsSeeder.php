<?php

namespace Database\Seeders;

use App\Models\PlatformSetting;
use App\Models\Subject;
use Illuminate\Database\Seeder;

class SubjectAndSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $subjects = [
            ['name' => 'Matematyka', 'slug' => 'matematyka', 'icon' => 'Calculator', 'color' => '#2563EB', 'description' => 'Algebra, geometria, analiza i przygotowanie do matury.', 'sort_order' => 1],
            ['name' => 'Fizyka', 'slug' => 'fizyka', 'icon' => 'Atom', 'color' => '#7C3AED', 'description' => 'Mechanika, elektryczność, optyka i zadania olimpijskie.', 'sort_order' => 2],
            ['name' => 'Chemia', 'slug' => 'chemia', 'icon' => 'FlaskConical', 'color' => '#10B981', 'description' => 'Stechiometria, chemia organiczna i arkusze maturalne.', 'sort_order' => 3],
            ['name' => 'Biologia', 'slug' => 'biologia', 'icon' => 'Dna', 'color' => '#059669', 'description' => 'Genetyka, fizjologia człowieka i ekologia.', 'sort_order' => 4],
            ['name' => 'Język polski', 'slug' => 'jezyk-polski', 'icon' => 'BookOpen', 'color' => '#DC2626', 'description' => 'Rozprawki, lektury, matura ustna i pisemna.', 'sort_order' => 5],
            ['name' => 'Angielski', 'slug' => 'angielski', 'icon' => 'Languages', 'color' => '#0284C7', 'description' => 'Konwersacje, gramatyka, egzaminy B2/C1 i matura.', 'sort_order' => 6],
            ['name' => 'Historia', 'slug' => 'historia', 'icon' => 'Landmark', 'color' => '#D97706', 'description' => 'Historia Polski i powszechna, praca ze źródłami.', 'sort_order' => 7],
            ['name' => 'Geografia', 'slug' => 'geografia', 'icon' => 'Globe', 'color' => '#0D9488', 'description' => 'Geografia fizyczna, społeczno-ekonomiczna i mapy.', 'sort_order' => 8],
            ['name' => 'Informatyka', 'slug' => 'informatyka', 'icon' => 'Code2', 'color' => '#4F46E5', 'description' => 'Algorytmy, Python, C++, SQL i arkusze maturalne.', 'sort_order' => 9],
        ];

        foreach ($subjects as $subject) {
            Subject::updateOrCreate(
                ['slug' => $subject['slug']],
                [...$subject, 'is_active' => true]
            );
        }

        $settings = [
            ['key' => 'platform_name', 'value' => 'KorkiOdUcznia.pl', 'type' => 'string', 'group' => 'general', 'description' => 'Nazwa wyświetlana platformy'],
            ['key' => 'platform_tagline', 'value' => 'Uczniowie pomagają uczniom. Ucz się i zarabiaj na swojej wiedzy.', 'type' => 'string', 'group' => 'general', 'description' => 'Hasło przewodnie serwisu'],
            ['key' => 'platform_description', 'value' => 'Nowoczesny polski marketplace korepetycji rówieśniczych dla uczniów szkół podstawowych, średnich i studentów.', 'type' => 'text', 'group' => 'general', 'description' => 'Opis platformy'],
            ['key' => 'platform_commission_percent', 'value' => '12', 'type' => 'decimal', 'group' => 'finance', 'description' => 'Konfiguracyjna prowizja platformy (%) — wyłącznie informacyjna na etapie lokalnym'],
            ['key' => 'min_lesson_price', 'value' => '25', 'type' => 'decimal', 'group' => 'finance', 'description' => 'Minimalna stawka za godzinę lekcji (PLN)'],
            ['key' => 'max_lesson_price', 'value' => '250', 'type' => 'decimal', 'group' => 'finance', 'description' => 'Maksymalna stawka za godzinę lekcji (PLN)'],
            ['key' => 'terms_content', 'value' => "1. KorkiOdUcznia.pl łączy uczniów poszukujących wsparcia edukacyjnego z uczniami i studentami udzielającymi korepetycji.\n2. Osoby niepełnoletnie korzystają z platformy za wiedzą i zgodą opiekuna prawnego.\n3. Szanujemy kulturę wypowiedzi, bezpieczeństwo danych (RODO) i uczciwość akademicką.", 'type' => 'text', 'group' => 'legal', 'description' => 'Skrócony regulamin platformy'],
            ['key' => 'contact_email', 'value' => 'kontakt@korkioducznia.pl', 'type' => 'string', 'group' => 'contact', 'description' => 'Adres kontaktowy'],
            ['key' => 'contact_phone', 'value' => '+48 22 000 11 22', 'type' => 'string', 'group' => 'contact', 'description' => 'Telefon kontaktowy'],
            ['key' => 'maintenance_mode', 'value' => '0', 'type' => 'boolean', 'group' => 'system', 'description' => 'Tryb konserwacji wyłączający dostęp dla użytkowników niebędących administratorami'],
            ['key' => 'maintenance_message', 'value' => 'Trwają zaplanowane prace konserwacyjne nad KorkiOdUcznia.pl. Wrócimy za kilka minut!', 'type' => 'text', 'group' => 'system', 'description' => 'Komunikat trybu konserwacji'],
        ];

        foreach ($settings as $setting) {
            PlatformSetting::updateOrCreate(['key' => $setting['key']], $setting);
        }
        PlatformSetting::clearCache();
    }
}
