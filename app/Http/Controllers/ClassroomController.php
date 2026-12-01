<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\BookingStatusHistory;
use App\Models\ClassroomSession;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\TaskSet;
use App\Models\TutorProfile;
use App\Services\BadgeService;
use App\Services\NotificationService;
use App\Services\SafeUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ClassroomController extends Controller
{
    public function show(Request $request, string $token): Response
    {
        $booking = Booking::where('classroom_token', $token)
            ->with(['student.profile', 'student.badges', 'tutor.profile', 'tutor.badges', 'subject', 'classroomSession'])
            ->firstOrFail();

        Gate::authorize('enterClassroom', $booking);

        $defaultAgenda = $this->defaultAgendaFor($booking->duration_minutes);
        $defaultTimer = $this->defaultTimerState();
        $defaultChecklist = $this->defaultChecklist();

        $session = $booking->classroomSession ?? ClassroomSession::create([
            'booking_id' => $booking->id,
            'webrtc_provider' => 'p2p-webrtc',
            'recording_enabled' => false,
            'board_locked' => false,
            'board_version' => 1,
            'agenda_items' => $defaultAgenda,
            'timer_state' => $defaultTimer,
            'lesson_checklist' => $defaultChecklist,
            'prepared_tasks' => [],
            'rtc_state' => ['next_seq' => 1, 'peers' => [], 'signals' => []],
        ]);

        $dirty = [];
        if (! $session->started_at) {
            $dirty['started_at'] = now();
        }
        if (empty($session->agenda_items)) {
            $dirty['agenda_items'] = $defaultAgenda;
        }
        if (empty($session->timer_state)) {
            $dirty['timer_state'] = $defaultTimer;
        }
        if (empty($session->lesson_checklist)) {
            $dirty['lesson_checklist'] = $defaultChecklist;
        }
        if ($session->board_version < 1) {
            $dirty['board_version'] = 1;
        }
        if ($dirty !== []) {
            $session->update($dirty);
            $session->refresh();
        }

        $conversation = Conversation::between($booking->student_id, $booking->tutor_id, $booking->id);
        $chatMessages = $this->formatChatMessages($conversation, $request->user()->id);

        $taskSets = TaskSet::query()
            ->where(function ($q) use ($request) {
                $q->where('is_public', true)->orWhere('created_by', $request->user()->id);
            })
            ->with('subject')
            ->get()
            ->sortByDesc(fn (TaskSet $ts) => ($ts->subject_id === $booking->subject_id ? 1000 : 0) + $ts->id)
            ->values()
            ->map(fn (TaskSet $ts) => [
                'id' => $ts->id,
                'subject_id' => $ts->subject_id,
                'subject_name' => $ts->subject?->name ?? 'Ogólny',
                'title' => $ts->title,
                'level' => $ts->level,
                'category' => $ts->category,
                'description' => $ts->description,
                'tasks' => $ts->tasks ?? [],
                'is_mine' => $ts->created_by === $request->user()->id,
            ]);

        return Inertia::render('Classroom/Show', [
            'booking' => [
                'id' => $booking->id,
                'booking_code' => $booking->booking_code,
                'subject_id' => $booking->subject_id,
                'subject_name' => $booking->subject->name,
                'subject_color' => $booking->subject->color ?? '#2563EB',
                'topic' => $booking->topic,
                'student_notes' => $booking->student_notes,
                'duration_minutes' => $booking->duration_minutes,
                'scheduled_start_at' => $booking->scheduled_start_at->format('d.m.Y H:i'),
                'status' => $booking->status,
                'classroom_token' => $booking->classroom_token,
                'student_name' => $booking->student->name,
                'student_avatar' => $booking->student->avatar_url,
                'student_badges' => BadgeService::formatForUser($booking->student, 2),
                'tutor_name' => $booking->tutor->name,
                'tutor_avatar' => $booking->tutor->avatar_url,
                'tutor_badges' => BadgeService::formatForUser($booking->tutor, 2),
                'is_tutor' => $booking->tutor_id === $request->user()->id,
            ],
            'session' => [
                'shared_notes' => $session->shared_notes ?? '',
                'homework_notes' => $session->homework_notes ?? '',
                'whiteboard_data' => $session->whiteboard_data ?? '[]',
                'board_locked' => (bool) $session->board_locked,
                'board_version' => (int) ($session->board_version ?: 1),
                'agenda_items' => $session->agenda_items ?? $defaultAgenda,
                'timer_state' => $session->timer_state ?? $defaultTimer,
                'lesson_checklist' => $session->lesson_checklist ?? $defaultChecklist,
                'prepared_tasks' => $session->prepared_tasks ?? [],
                'webrtc_provider' => $session->webrtc_provider,
                'recording_enabled' => $session->recording_enabled,
                'started_at_iso' => $session->started_at?->toIso8601String(),
                'ended_at_iso' => $session->ended_at?->toIso8601String(),
            ],
            'taskSets' => $taskSets,
            'conversationId' => $conversation->id,
            'chatMessages' => $chatMessages,
        ]);
    }

    public function sync(Request $request, string $token): JsonResponse
    {
        $booking = Booking::where('classroom_token', $token)
            ->with('classroomSession')
            ->firstOrFail();

        Gate::authorize('enterClassroom', $booking);

        $session = $booking->classroomSession ?? ClassroomSession::create([
            'booking_id' => $booking->id,
            'board_version' => 1,
        ]);

        $user = $request->user();
        $myRole = $booking->tutor_id === $user->id ? 'tutor' : 'student';
        $sinceBoardVersion = (int) $request->query('since_board_version', 0);
        $sinceSignalSeq = (int) $request->query('since_signal_seq', 0);

        $rtcState = $session->rtc_state ?? ['next_seq' => 1, 'peers' => [], 'signals' => []];
        $nowMs = (int) round(microtime(true) * 1000);
        $activePeers = [];
        foreach (($rtcState['peers'] ?? []) as $role => $peerInfo) {
            if (($nowMs - (int) ($peerInfo['last_seen_ms'] ?? 0)) <= 15000) {
                $activePeers[$role] = $peerInfo;
            }
        }

        $signals = collect($rtcState['signals'] ?? [])
            ->filter(function ($sig) use ($myRole, $sinceSignalSeq) {
                return (int) ($sig['seq'] ?? 0) > $sinceSignalSeq
                    && ($sig['from_role'] ?? '') !== $myRole;
            })
            ->values()
            ->all();

        $conversation = Conversation::between($booking->student_id, $booking->tutor_id, $booking->id);
        $currentBoardVersion = (int) ($session->board_version ?: 1);

        return response()->json([
            'ok' => true,
            'booking_status' => $booking->status,
            'board_locked' => (bool) $session->board_locked,
            'board_version' => $currentBoardVersion,
            'whiteboard_data' => $currentBoardVersion !== $sinceBoardVersion ? ($session->whiteboard_data ?? '[]') : null,
            'shared_notes' => $session->shared_notes ?? '',
            'homework_notes' => $session->homework_notes ?? '',
            'agenda_items' => $session->agenda_items ?? [],
            'timer_state' => $session->timer_state ?? $this->defaultTimerState(),
            'lesson_checklist' => $session->lesson_checklist ?? [],
            'prepared_tasks' => $session->prepared_tasks ?? [],
            'chat_messages' => $this->formatChatMessages($conversation, $user->id),
            'rtc' => [
                'peers' => $activePeers,
                'signals' => $signals,
            ],
        ]);
    }

    public function saveState(Request $request, string $token): RedirectResponse|JsonResponse
    {
        $booking = Booking::where('classroom_token', $token)->firstOrFail();
        Gate::authorize('enterClassroom', $booking);

        $validated = $request->validate([
            'shared_notes' => ['nullable', 'string', 'max:20000'],
            'homework_notes' => ['nullable', 'string', 'max:10000'],
            'whiteboard_data' => ['nullable', 'string', 'max:16000000'],
            'board_locked' => ['nullable', 'boolean'],
            'agenda_items' => ['nullable', 'array', 'max:15'],
            'agenda_items.*.id' => ['required_with:agenda_items', 'string', 'max:40'],
            'agenda_items.*.title' => ['required_with:agenda_items', 'string', 'max:120'],
            'agenda_items.*.duration_minutes' => ['required_with:agenda_items', 'integer', 'min:1', 'max:180'],
            'agenda_items.*.status' => ['required_with:agenda_items', 'in:pending,active,done'],
            'timer_state' => ['nullable', 'array'],
            'timer_state.status' => ['nullable', 'in:idle,running,paused'],
            'timer_state.accumulated_seconds' => ['nullable', 'integer', 'min:0', 'max:86400'],
            'timer_state.started_timestamp_ms' => ['nullable', 'integer', 'min:0'],
            'timer_state.extended_minutes' => ['nullable', 'integer', 'min:0', 'max:120'],
            'timer_state.current_phase' => ['nullable', 'string', 'max:120'],
            'timer_state.break_until_ms' => ['nullable', 'integer', 'min:0'],
            'lesson_checklist' => ['nullable', 'array', 'max:20'],
            'lesson_checklist.*.id' => ['required_with:lesson_checklist', 'string', 'max:40'],
            'lesson_checklist.*.text' => ['required_with:lesson_checklist', 'string', 'max:180'],
            'lesson_checklist.*.done' => ['required_with:lesson_checklist', 'boolean'],
            'prepared_tasks' => ['nullable', 'array', 'max:30'],
            'prepared_tasks.*.id' => ['required_with:prepared_tasks', 'string', 'max:50'],
            'prepared_tasks.*.title' => ['nullable', 'string', 'max:180'],
            'prepared_tasks.*.content' => ['nullable', 'string', 'max:8000'],
            'prepared_tasks.*.hint' => ['nullable', 'string', 'max:1000'],
            'prepared_tasks.*.answer' => ['nullable', 'string', 'max:1000'],
            'prepared_tasks.*.image_url' => ['nullable', 'string', 'max:2000'],
            'prepared_tasks.*.difficulty' => ['nullable', 'string', 'max:30'],
            'prepared_tasks.*.done' => ['nullable', 'boolean'],
        ]);

        $isTutor = $booking->tutor_id === $request->user()->id;

        $result = DB::transaction(function () use ($booking, $validated, $isTutor) {
            $session = ClassroomSession::where('booking_id', $booking->id)->lockForUpdate()->first();
            if (! $session) {
                $session = ClassroomSession::create([
                    'booking_id' => $booking->id,
                    'board_version' => 1,
                ]);
            }

            if ($session->board_locked && ! $isTutor && (array_key_exists('whiteboard_data', $validated) || array_key_exists('shared_notes', $validated))) {
                return ['locked' => true, 'session' => $session];
            }

            $update = [
                'lesson_checklist' => $validated['lesson_checklist'] ?? $session->lesson_checklist,
            ];

            if (array_key_exists('shared_notes', $validated)) {
                $update['shared_notes'] = $validated['shared_notes'];
            }
            if (array_key_exists('homework_notes', $validated) && $isTutor) {
                $update['homework_notes'] = $validated['homework_notes'];
            } elseif (array_key_exists('homework_notes', $validated) && ! $session->board_locked) {
                $update['homework_notes'] = $validated['homework_notes'];
            }

            if (
                array_key_exists('whiteboard_data', $validated)
                && $validated['whiteboard_data'] !== null
                && $validated['whiteboard_data'] !== $session->whiteboard_data
            ) {
                $update['whiteboard_data'] = $validated['whiteboard_data'];
                $update['board_version'] = ((int) $session->board_version) + 1;
            }

            // Zarządzanie blokadą tablicy, czasem, agendą i zadaniami należy wyłącznie do korepetytora
            if ($isTutor) {
                if (array_key_exists('board_locked', $validated) && $validated['board_locked'] !== null) {
                    $update['board_locked'] = (bool) $validated['board_locked'];
                }
                if (array_key_exists('agenda_items', $validated) && $validated['agenda_items'] !== null) {
                    $update['agenda_items'] = $validated['agenda_items'];
                }
                if (array_key_exists('timer_state', $validated) && $validated['timer_state'] !== null) {
                    $update['timer_state'] = array_merge(
                        [
                            'status' => 'idle',
                            'accumulated_seconds' => 0,
                            'started_timestamp_ms' => null,
                            'extended_minutes' => 0,
                            'current_phase' => 'Rozgrzewka i sprawdzenie celu lekcji',
                            'break_until_ms' => null,
                        ],
                        $validated['timer_state']
                    );
                }
                if (array_key_exists('prepared_tasks', $validated) && $validated['prepared_tasks'] !== null) {
                    $update['prepared_tasks'] = collect($validated['prepared_tasks'])
                        ->map(fn (array $task) => [
                            ...$task,
                            'title' => (string) ($task['title'] ?? 'Zadanie'),
                            'content' => (string) ($task['content'] ?? ''),
                        ])
                        ->values()
                        ->all();
                }
            }

            $session->update($update);
            $session->refresh();

            return ['locked' => false, 'session' => $session];
        });

        if ($result['locked']) {
            if ($request->expectsJson()) {
                return response()->json([
                    'ok' => false,
                    'locked' => true,
                    'message' => 'Korepetytor zablokował edycję tablicy i notatek.',
                ], 423);
            }

            return back()->with('warning', 'Korepetytor zablokował edycję tablicy.');
        }

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'board_version' => (int) $result['session']->board_version,
                'board_locked' => (bool) $result['session']->board_locked,
            ]);
        }

        return back()->with('success', 'Stan klasy, tablicy i zadań został zapisany.');
    }

    public function uploadImage(Request $request, string $token): JsonResponse
    {
        $booking = Booking::where('classroom_token', $token)->with('classroomSession')->firstOrFail();
        Gate::authorize('enterClassroom', $booking);

        $isTutor = $booking->tutor_id === $request->user()->id;
        if ($booking->classroomSession?->board_locked && ! $isTutor) {
            return response()->json([
                'ok' => false,
                'message' => 'Tablica jest zablokowana przez korepetytora.',
            ], 423);
        }

        $request->validate([
            'image' => SafeUploadService::imageRules(true, 4096),
        ], [
            'image.max' => 'Zdjęcie na tablicę może mieć maksymalnie 4 MB.',
        ]);

        $path = SafeUploadService::store($request->file('image'), 'classroom_assets', 'public');

        return response()->json([
            'ok' => true,
            'url' => SafeUploadService::publicUrl($path),
        ]);
    }

    public function signal(Request $request, string $token): JsonResponse
    {
        $booking = Booking::where('classroom_token', $token)->firstOrFail();
        Gate::authorize('enterClassroom', $booking);

        $validated = $request->validate([
            'type' => ['required', 'in:hello,offer,answer,ice,media-state,bye'],
            'peer_id' => ['required', 'string', 'max:64'],
            'target_peer_id' => ['nullable', 'string', 'max:64'],
            'cam' => ['nullable', 'boolean'],
            'mic' => ['nullable', 'boolean'],
            'payload' => ['nullable', 'array'],
        ]);

        $myRole = $booking->tutor_id === $request->user()->id ? 'tutor' : 'student';
        $nowMs = (int) round(microtime(true) * 1000);

        $seq = DB::transaction(function () use ($booking, $validated, $myRole, $nowMs) {
            $session = ClassroomSession::where('booking_id', $booking->id)->lockForUpdate()->first();
            if (! $session) {
                $session = ClassroomSession::create([
                    'booking_id' => $booking->id,
                    'board_version' => 1,
                    'webrtc_provider' => 'p2p-webrtc',
                    'rtc_state' => ['next_seq' => 1, 'peers' => [], 'signals' => []],
                ]);
            }

            $rtc = $session->rtc_state ?? ['next_seq' => 1, 'peers' => [], 'signals' => []];
            $peers = $rtc['peers'] ?? [];

            if ($validated['type'] === 'bye') {
                unset($peers[$myRole]);
            } else {
                $existingPeer = $peers[$myRole] ?? [];
                $peers[$myRole] = [
                    'peer_id' => $validated['peer_id'],
                    'cam' => array_key_exists('cam', $validated) && $validated['cam'] !== null
                        ? (bool) $validated['cam']
                        : (bool) ($existingPeer['cam'] ?? false),
                    'mic' => array_key_exists('mic', $validated) && $validated['mic'] !== null
                        ? (bool) $validated['mic']
                        : (bool) ($existingPeer['mic'] ?? false),
                    'last_seen_ms' => $nowMs,
                ];
            }

            $seq = (int) ($rtc['next_seq'] ?? 1);
            $signals = collect($rtc['signals'] ?? [])
                ->filter(fn ($s) => ($nowMs - (int) ($s['ts'] ?? 0)) <= 120000)
                ->values()
                ->all();

            if ($validated['type'] !== 'media-state') {
                $signals[] = [
                    'seq' => $seq,
                    'type' => $validated['type'],
                    'from_role' => $myRole,
                    'peer_id' => $validated['peer_id'],
                    'target_peer_id' => $validated['target_peer_id'] ?? null,
                    'payload' => $validated['payload'] ?? null,
                    'ts' => $nowMs,
                ];
                $seq++;
            }

            if (count($signals) > 90) {
                $signals = array_slice($signals, -90);
            }

            $session->update([
                'webrtc_provider' => 'p2p-webrtc',
                'rtc_state' => [
                    'next_seq' => $seq,
                    'peers' => $peers,
                    'signals' => $signals,
                ],
            ]);

            return $seq - 1;
        });

        return response()->json(['ok' => true, 'seq' => $seq]);
    }

    public function storeTaskSet(Request $request, string $token): JsonResponse
    {
        $booking = Booking::where('classroom_token', $token)->firstOrFail();
        Gate::authorize('enterClassroom', $booking);
        abort_unless($booking->tutor_id === $request->user()->id, 403);

        $validated = $request->validate([
            'title' => ['required', 'string', 'min:3', 'max:160'],
            'level' => ['required', 'in:szkola_podstawowa,szkola_srednia,matura_podstawowa,matura_rozszerzona,studia'],
            'category' => ['nullable', 'string', 'max:80'],
            'tasks' => ['required', 'array', 'min:1', 'max:30'],
            'tasks.*.id' => ['required', 'string', 'max:50'],
            'tasks.*.title' => ['required', 'string', 'max:180'],
            'tasks.*.content' => ['required', 'string', 'max:4000'],
            'tasks.*.hint' => ['nullable', 'string', 'max:1000'],
            'tasks.*.answer' => ['nullable', 'string', 'max:1000'],
        ]);

        $taskSet = TaskSet::create([
            'subject_id' => $booking->subject_id,
            'created_by' => $request->user()->id,
            'title' => $validated['title'],
            'level' => $validated['level'],
            'category' => ! empty($validated['category']) ? $validated['category'] : 'Zbiór własny',
            'description' => 'Zbiór zadań zapisany bezpośrednio z wirtualnej klasy.',
            'tasks' => $validated['tasks'],
            'is_public' => false,
        ]);

        return response()->json([
            'ok' => true,
            'taskSet' => [
                'id' => $taskSet->id,
                'subject_id' => $taskSet->subject_id,
                'subject_name' => $booking->subject->name,
                'title' => $taskSet->title,
                'level' => $taskSet->level,
                'category' => $taskSet->category,
                'description' => $taskSet->description,
                'tasks' => $taskSet->tasks ?? [],
                'is_mine' => true,
            ],
        ]);
    }

    public function completeLesson(Request $request, string $token): RedirectResponse
    {
        $booking = Booking::where('classroom_token', $token)->with(['tutor', 'student'])->firstOrFail();
        Gate::authorize('updateStatus', $booking);

        if ($booking->status !== Booking::STATUS_CONFIRMED) {
            return back()->with('error', 'Tylko potwierdzoną lekcję można zakończyć z poziomu klasy.');
        }

        DB::transaction(function () use ($booking, $request): void {
            BookingStatusHistory::create([
                'booking_id' => $booking->id,
                'from_status' => $booking->status,
                'to_status' => Booking::STATUS_COMPLETED,
                'changed_by' => $request->user()->id,
                'note' => 'Lekcja zakończona przez korepetytora bezpośrednio w wirtualnej klasie.',
                'created_at' => now(),
            ]);

            $booking->update([
                'status' => Booking::STATUS_COMPLETED,
                'completed_at' => now(),
            ]);

            $booking->classroomSession?->update(['ended_at' => now()]);
            TutorProfile::where('user_id', $booking->tutor_id)->increment('lessons_completed_count');
        });

        BadgeService::syncAutomaticBadges($booking->tutor);
        BadgeService::syncAutomaticBadges($booking->student);

        NotificationService::send(
            $booking->student_id,
            'booking_completed',
            'Lekcja zakończona — sprawdź notatki i wystaw opinię!',
            "Korepetytor {$booking->tutor->name} zakończył lekcję {$booking->booking_code}.",
            route('student.lessons')
        );

        return back()->with('success', 'Lekcja została pomyślnie zakończona!');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function formatChatMessages(Conversation $conversation, int $currentUserId): array
    {
        return $conversation->messages()
            ->with('sender')
            ->orderByDesc('created_at')
            ->limit(40)
            ->get()
            ->reverse()
            ->values()
            ->map(fn (Message $m) => [
                'id' => $m->id,
                'sender_name' => $m->sender->name,
                'body' => $m->body,
                'time' => $m->created_at->format('H:i'),
                'is_mine' => $m->sender_id === $currentUserId,
            ])
            ->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function defaultAgendaFor(int $durationMinutes): array
    {
        $warmup = max(5, (int) round($durationMinutes * 0.15));
        $theory = max(10, (int) round($durationMinutes * 0.35));
        $practice = max(10, (int) round($durationMinutes * 0.4));
        $summary = max(5, $durationMinutes - $warmup - $theory - $practice);

        return [
            ['id' => 'a1', 'title' => 'Rozgrzewka i sprawdzenie celu lekcji', 'duration_minutes' => $warmup, 'status' => 'active'],
            ['id' => 'a2', 'title' => 'Wyjaśnienie głównego materiału', 'duration_minutes' => $theory, 'status' => 'pending'],
            ['id' => 'a3', 'title' => 'Wspólne zadania na tablicy', 'duration_minutes' => $practice, 'status' => 'pending'],
            ['id' => 'a4', 'title' => 'Podsumowanie i praca domowa', 'duration_minutes' => $summary, 'status' => 'pending'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function defaultTimerState(): array
    {
        return [
            'status' => 'idle',
            'accumulated_seconds' => 0,
            'started_timestamp_ms' => null,
            'extended_minutes' => 0,
            'current_phase' => 'Rozgrzewka i sprawdzenie celu lekcji',
            'break_until_ms' => null,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function defaultChecklist(): array
    {
        return [
            ['id' => 'c1', 'text' => 'Ustalić cel i największe trudności ucznia', 'done' => false],
            ['id' => 'c2', 'text' => 'Rozwiązać przykładowe zadania krok po kroku', 'done' => false],
            ['id' => 'c3', 'text' => 'Zostawić podsumowanie i zadania powtórkowe', 'done' => false],
        ];
    }
}
