<?php

namespace App\Contracts;

use App\Models\Message;

/**
 * Kontrakt transportu czasu rzeczywistego pod przyszłą integrację WebSocket (np. Laravel Reverb / Pusher).
 * W obecnej wersji lokalnej komunikacja działa poprzez odświeżanie (polling) po stronie klienta.
 */
interface RealtimeTransportInterface
{
    public function broadcastMessage(Message $message): void;
}
