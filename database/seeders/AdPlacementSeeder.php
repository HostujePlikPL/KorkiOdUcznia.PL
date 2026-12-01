<?php

namespace Database\Seeders;

use App\Models\AdPlacement;
use Illuminate\Database\Seeder;

class AdPlacementSeeder extends Seeder
{
    public function run(): void
    {
        $ads = [
            [
                'title' => 'Pakiet Maturalny 2027 — Arkusze CKE i Powtórki',
                'slot_key' => AdPlacement::SLOT_HOME_BANNER,
                'ad_type' => 'internal_promo',
                'badge_text' => 'Reklama • Edukacja',
                'description' => 'Przygotuj się do matury z matematyki, polskiego i angielskiego z doświadczonymi laureatami olimpiad.',
                'cta_text' => 'Znajdź korepetytora maturalnego',
                'target_url' => '/tutors?level=matura_rozszerzona',
                'accent_color' => '#2563EB',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'title' => 'Zostań korepetytorem i zarabiaj między lekcjami',
                'slot_key' => AdPlacement::SLOT_MARKETPLACE_SIDEBAR,
                'ad_type' => 'internal_promo',
                'badge_text' => 'Sponsorowane',
                'description' => 'Pomagasz znajomym z klasy? Włącz tryb korepetytora w ustawieniach i zacznij prowadzić własne zajęcia online.',
                'cta_text' => 'Włącz tryb korepetytora',
                'target_url' => '/settings/account',
                'accent_color' => '#7C3AED',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'title' => 'Szybkie konsultacje 1-na-1 przed sprawdzianem',
                'slot_key' => AdPlacement::SLOT_COMMUNITY_FEED,
                'ad_type' => 'internal_promo',
                'badge_text' => 'Reklama',
                'description' => 'Masz zaległości z fizyki lub chemii? Zarezerwuj 45-minutową lekcję z tablicą interaktywną.',
                'cta_text' => 'Przeglądaj wolne terminy',
                'target_url' => '/tutors',
                'accent_color' => '#10B981',
                'sort_order' => 1,
                'is_active' => true,
            ],
        ];

        foreach ($ads as $ad) {
            AdPlacement::updateOrCreate(
                ['slot_key' => $ad['slot_key'], 'title' => $ad['title']],
                $ad
            );
        }
    }
}
