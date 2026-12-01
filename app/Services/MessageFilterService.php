<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Support\Str;

class MessageFilterService
{
    /**
     * Analizuje wiadomość pod kątem spamu oraz decyduje, czy wątek trafia do Odebranych, Próśb czy Spamu.
     *
     * @return array{is_spam: bool, score: int, reason: ?string}
     */
    public function analyzeSpam(string $body, User $sender): array
    {
        $score = 0;
        $reasons = [];
        $lower = Str::lower($body);

        $spamKeywords = [
            'kasyno',
            'casino',
            'kryptowalut',
            'bitcoin',
            'szybki zarobek',
            'zarabiaj w domu',
            'darmowe pieniądze',
            'kliknij link',
            'wygrałeś',
            'blik na numer',
            'przelew poza platformą',
            'onlyfans',
            'viagra',
            'loan',
            'crypto airdrop',
        ];

        foreach ($spamKeywords as $keyword) {
            if (Str::contains($lower, $keyword)) {
                $score += 50;
                $reasons[] = "podejrzana fraza („{$keyword}”)";
            }
        }

        // Podejrzane skrócone linki lub zewnętrzne komunikatory przy pierwszym kontakcie
        if (preg_match('/(bit\.ly|tinyurl\.com|t\.me\/|wa\.me\/|shorturl\.at)/i', $body)) {
            $score += 45;
            $reasons[] = 'skrócony link lub zewnętrzny komunikator';
        }

        // Dowolny adres URL w wiadomości zwiększa ostrożność
        if (preg_match('/https?:\/\/[^\s]+/i', $body)) {
            $score += 20;
            if (empty($reasons)) {
                $reasons[] = 'zewnętrzny adres URL';
            }
        }

        // Nadmiar wielkich liter (krzyk / spam reklamowy)
        $lettersOnly = preg_replace('/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/u', '', $body);
        if (mb_strlen($lettersOnly) >= 20) {
            $upperOnly = preg_replace('/[^A-ZĄĆĘŁŃÓŚŹŻ]/u', '', $lettersOnly);
            if ((mb_strlen($upperOnly) / mb_strlen($lettersOnly)) > 0.7) {
                $score += 30;
                $reasons[] = 'nadmiar wielkich liter';
            }
        }

        // Masowe wysyłanie identycznych wiadomości w krótkim czasie (anty-spam)
        $recentIdenticalCount = Message::query()
            ->where('sender_id', $sender->id)
            ->where('body', $body)
            ->where('created_at', '>=', now()->subMinutes(15))
            ->count();

        if ($recentIdenticalCount >= 2) {
            $score += 60;
            $reasons[] = 'powtarzalna wiadomość masowa';
        }

        $isSpam = $score >= 50;

        return [
            'is_spam' => $isSpam,
            'score' => min(100, $score),
            'reason' => $isSpam ? 'Wykryto potencjalny spam: '.implode(', ', array_unique($reasons)) : null,
        ];
    }

    /**
     * Sprawdza, czy użytkownicy pisali ze sobą wcześniej lub mieli wspólną lekcję (rezerwację).
     */
    public function hasPriorRelationship(int $userAId, int $userBId, Conversation $conversation): bool
    {
        $hasBooking = Booking::query()
            ->where(fn ($q) => $q->where('student_id', $userAId)->where('tutor_id', $userBId))
            ->orWhere(fn ($q) => $q->where('student_id', $userBId)->where('tutor_id', $userAId))
            ->exists();

        if ($hasBooking) {
            return true;
        }

        // Jeśli druga strona już kiedyś odpowiedziała w tym wątku, to była wcześniejsza rozmowa
        $otherHasReplied = $conversation->messages()
            ->where('sender_id', '!=', $userAId)
            ->exists();

        return $otherHasReplied || $conversation->is_accepted;
    }
}
