<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Services\MessageFilterService;
use App\Services\NotificationService;
use App\Services\SafeUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MessageController extends Controller
{
    public function __construct(private readonly MessageFilterService $filterService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $activeId = $request->query('conversation');
        $requestedFolder = $request->query('folder');
        $search = trim((string) $request->query('search', ''));

        $allConversations = Conversation::query()
            ->where(fn ($q) => $q->where('participant_one_id', $user->id)->orWhere('participant_two_id', $user->id))
            ->with(['participantOne.profile', 'participantTwo.profile', 'latestMessage'])
            ->orderByDesc('last_message_at')
            ->orderByDesc('id')
            ->get();

        // Jeśli otwarto konkretny wątek, automatycznie dopasuj aktywny folder (chyba że podano jawnie)
        $targetConv = $activeId ? $allConversations->firstWhere('id', (int) $activeId) : null;
        $activeFolder = in_array($requestedFolder, [Conversation::FOLDER_INBOX, Conversation::FOLDER_REQUESTS, Conversation::FOLDER_SPAM], true)
            ? $requestedFolder
            : ($targetConv ? $targetConv->folder : Conversation::FOLDER_INBOX);

        $folderCounts = [
            'inbox' => $allConversations->where('folder', Conversation::FOLDER_INBOX)->count(),
            'requests' => $allConversations->filter(fn (Conversation $c) => $c->folder === Conversation::FOLDER_REQUESTS)->count(),
            'spam' => $allConversations->where('folder', Conversation::FOLDER_SPAM)->count(),
        ];

        $filteredConversations = $allConversations
            ->where('folder', $activeFolder)
            ->filter(function (Conversation $c) use ($user, $search) {
                if ($search === '') {
                    return true;
                }
                $other = $c->otherParticipantFor($user->id);
                $haystack = mb_strtolower(($other?->name ?? '').' '.($c->latestMessage?->body ?? ''));

                return str_contains($haystack, mb_strtolower($search));
            })
            ->values();

        $activeConversation = $targetConv && $targetConv->folder === $activeFolder
            ? $targetConv
            : ($targetConv ?? $filteredConversations->first());

        $messages = [];
        if ($activeConversation) {
            Gate::authorize('view', $activeConversation);

            Message::query()
                ->where('conversation_id', $activeConversation->id)
                ->where('sender_id', '!=', $user->id)
                ->whereNull('read_at')
                ->update(['read_at' => now()]);

            $messages = $activeConversation->messages()
                ->with('sender.profile')
                ->get()
                ->map(fn (Message $m) => [
                    'id' => $m->id,
                    'sender_id' => $m->sender_id,
                    'sender_name' => $m->sender->name,
                    'body' => $m->body,
                    'attachment_name' => $m->attachment_name,
                    'attachment_url' => $m->attachment_path ? route('messages.attachment', $m->id) : null,
                    'read_at' => $m->read_at?->format('H:i'),
                    'created_at' => $m->created_at->format('d.m H:i'),
                    'is_mine' => $m->sender_id === $user->id,
                ])->all();
        }

        $formattedConversations = $filteredConversations->map(function (Conversation $c) use ($user) {
            $other = $c->otherParticipantFor($user->id);
            $unreadCount = $c->messages()
                ->where('sender_id', '!=', $user->id)
                ->whereNull('read_at')
                ->count();

            return [
                'id' => $c->id,
                'other_id' => $other?->id,
                'other_name' => $other?->name ?? 'Użytkownik',
                'other_avatar' => $other?->avatar_url,
                'other_is_tutor' => (bool) ($other?->can_teach ?? false),
                'folder' => $c->folder,
                'is_accepted' => $c->is_accepted,
                'spam_reason' => $c->spam_reason,
                'last_message' => $c->latestMessage?->body ?? ($c->latestMessage?->attachment_name ? 'Załącznik' : 'Nowa rozmowa'),
                'last_at' => $c->last_message_at?->diffForHumans() ?? $c->created_at->diffForHumans(),
                'unread_count' => $unreadCount,
                'is_blocked' => $c->is_blocked,
                'blocked_by_me' => $c->blocked_by === $user->id,
            ];
        })->values()->all();

        $activeOther = $activeConversation?->otherParticipantFor($user->id);

        return Inertia::render('Messages/Index', [
            'conversations' => $formattedConversations,
            'activeFolder' => $activeFolder,
            'folderCounts' => $folderCounts,
            'search' => $search,
            'activeConversation' => $activeConversation ? [
                'id' => $activeConversation->id,
                'other_id' => $activeOther?->id,
                'other_name' => $activeOther?->name ?? 'Użytkownik',
                'other_avatar' => $activeOther?->avatar_url,
                'other_is_tutor' => (bool) ($activeOther?->can_teach ?? false),
                'folder' => $activeConversation->folder,
                'is_accepted' => $activeConversation->is_accepted,
                'initiated_by_me' => $activeConversation->initiated_by === $user->id,
                'spam_reason' => $activeConversation->spam_reason,
                'is_blocked' => $activeConversation->is_blocked,
                'blocked_by_me' => $activeConversation->blocked_by === $user->id,
            ] : null,
            'messages' => $messages,
        ]);
    }

    public function start(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'recipient_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $user = $request->user();
        $recipient = User::with('profile')->findOrFail($validated['recipient_id']);

        if ($recipient->id === $user->id) {
            return back()->with('error', 'Nie możesz rozpocząć rozmowy z samym sobą.');
        }

        if ($recipient->profile && ! $recipient->profile->allow_direct_messages) {
            return back()->with('error', 'Ten użytkownik wyłączył przyjmowanie bezpośrednich wiadomości.');
        }

        $conversation = Conversation::between($user->id, $recipient->id);

        return redirect()->route('messages.index', [
            'conversation' => $conversation->id,
            'folder' => $conversation->folder,
        ]);
    }

    public function quickSend(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'recipient_id' => ['required', 'integer', 'exists:users,id'],
            'body' => ['required', 'string', 'min:2', 'max:3000'],
        ]);

        $user = $request->user();
        $recipient = User::with('profile')->findOrFail($validated['recipient_id']);

        if ($recipient->id === $user->id) {
            return back()->with('error', 'Nie możesz wysłać wiadomości do samego siebie.');
        }

        if ($recipient->profile && ! $recipient->profile->allow_direct_messages) {
            return back()->with('error', 'Ten korepetytor wyłączył przyjmowanie bezpośrednich wiadomości.');
        }

        $conversation = Conversation::between($user->id, $recipient->id);

        if ($conversation->is_blocked) {
            return back()->with('error', 'Ta rozmowa jest zablokowana.');
        }

        $this->deliverMessage($conversation, $user, $validated['body']);

        return redirect()->route('messages.index', [
            'conversation' => $conversation->id,
            'folder' => $conversation->folder,
        ])->with('success', $conversation->folder === Conversation::FOLDER_REQUESTS
            ? 'Wiadomość została wysłana (trafiła do folderu Próśb korepetytora).'
            : 'Wiadomość została wysłana.');
    }

    public function store(Request $request, Conversation $conversation): RedirectResponse|JsonResponse
    {
        Gate::authorize('sendMessage', $conversation);

        $validated = $request->validate([
            'body' => ['nullable', 'string', 'max:3000'],
            'attachment' => SafeUploadService::attachmentRules(5120),
        ], [
            'attachment.max' => 'Załącznik nie może przekraczać 5 MB.',
        ]);

        if (empty($validated['body']) && ! $request->hasFile('attachment')) {
            return back()->withErrors(['body' => 'Wpisz treść wiadomości lub dodaj załącznik.']);
        }

        $attachmentData = [];
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = SafeUploadService::store($file, 'message_attachments', 'local');
            $attachmentData = [
                'attachment_path' => $path,
                'attachment_name' => $file->getClientOriginalName(),
                'attachment_mime' => SafeUploadService::detectMimeType($file),
                'attachment_size' => $file->getSize(),
            ];
        }

        $msg = $this->deliverMessage($conversation, $request->user(), $validated['body'] ?? null, $attachmentData);
        Cache::forget("conv_typing_{$conversation->id}_{$request->user()->id}");

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'folder' => $conversation->fresh()->folder,
                'message' => [
                    'id' => $msg->id,
                    'sender_id' => $msg->sender_id,
                    'sender_name' => $request->user()->name,
                    'body' => $msg->body,
                    'attachment_name' => $msg->attachment_name,
                    'attachment_url' => $msg->attachment_path ? route('messages.attachment', $msg->id) : null,
                    'read_at' => null,
                    'created_at' => $msg->created_at->format('d.m H:i'),
                    'is_mine' => true,
                ],
            ]);
        }

        return back();
    }

    public function typing(Request $request, Conversation $conversation): JsonResponse
    {
        Gate::authorize('view', $conversation);
        Cache::put("conv_typing_{$conversation->id}_{$request->user()->id}", true, now()->addSeconds(5));

        return response()->json(['ok' => true]);
    }

    public function live(Request $request, Conversation $conversation): JsonResponse
    {
        Gate::authorize('view', $conversation);
        $user = $request->user();

        Message::query()
            ->where('conversation_id', $conversation->id)
            ->where('sender_id', '!=', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        $other = $conversation->otherParticipantFor($user->id);
        $otherTyping = $other ? (bool) Cache::get("conv_typing_{$conversation->id}_{$other->id}", false) : false;

        $messages = $conversation->messages()
            ->with('sender.profile')
            ->get()
            ->map(fn (Message $m) => [
                'id' => $m->id,
                'sender_id' => $m->sender_id,
                'sender_name' => $m->sender->name,
                'body' => $m->body,
                'attachment_name' => $m->attachment_name,
                'attachment_url' => $m->attachment_path ? route('messages.attachment', $m->id) : null,
                'read_at' => $m->read_at?->format('H:i'),
                'created_at' => $m->created_at->format('d.m H:i'),
                'is_mine' => $m->sender_id === $user->id,
            ])->all();

        return response()->json([
            'messages' => $messages,
            'other_typing' => $otherTyping,
            'is_blocked' => $conversation->is_blocked,
            'folder' => $conversation->folder,
            'spam_reason' => $conversation->spam_reason,
        ]);
    }

    public function acceptRequest(Request $request, Conversation $conversation): RedirectResponse
    {
        Gate::authorize('view', $conversation);

        $conversation->update([
            'folder' => Conversation::FOLDER_INBOX,
            'is_accepted' => true,
            'spam_score' => 0,
            'spam_reason' => null,
        ]);

        return redirect()->route('messages.index', [
            'conversation' => $conversation->id,
            'folder' => Conversation::FOLDER_INBOX,
        ])->with('success', 'Prośba o kontakt została zaakceptowana i przeniesiona do Odebranych.');
    }

    public function markSpam(Request $request, Conversation $conversation): RedirectResponse
    {
        Gate::authorize('view', $conversation);

        $conversation->update([
            'folder' => Conversation::FOLDER_SPAM,
            'is_accepted' => false,
            'spam_score' => 100,
            'spam_reason' => 'Oznaczono ręcznie jako spam przez użytkownika.',
        ]);

        return redirect()->route('messages.index', [
            'folder' => Conversation::FOLDER_SPAM,
            'conversation' => $conversation->id,
        ])->with('warning', 'Rozmowa została przeniesiona do folderu Spam.');
    }

    public function markNotSpam(Request $request, Conversation $conversation): RedirectResponse
    {
        Gate::authorize('view', $conversation);

        $conversation->update([
            'folder' => Conversation::FOLDER_INBOX,
            'is_accepted' => true,
            'spam_score' => 0,
            'spam_reason' => null,
        ]);

        return redirect()->route('messages.index', [
            'folder' => Conversation::FOLDER_INBOX,
            'conversation' => $conversation->id,
        ])->with('success', 'Przeniesiono rozmowę z powrotem do Odebranych.');
    }

    public function downloadAttachment(Request $request, Message $message): BinaryFileResponse|StreamedResponse
    {
        $conversation = $message->conversation;
        Gate::authorize('view', $conversation);

        abort_unless(SafeUploadService::exists($message->attachment_path, 'local'), 404);

        return SafeUploadService::downloadLocal(
            (string) $message->attachment_path,
            $message->attachment_name ?? 'zalacznik',
            $message->attachment_mime
        );
    }

    public function toggleBlock(Request $request, Conversation $conversation): RedirectResponse
    {
        Gate::authorize('block', $conversation);

        if ($conversation->is_blocked) {
            if ($conversation->blocked_by !== $request->user()->id) {
                return back()->with('error', 'Rozmowa została zablokowana przez drugą stronę.');
            }
            $conversation->update(['is_blocked' => false, 'blocked_by' => null]);

            return back()->with('info', 'Odblokowano rozmowę.');
        }

        $conversation->update(['is_blocked' => true, 'blocked_by' => $request->user()->id]);

        return back()->with('warning', 'Użytkownik został zablokowany w tej rozmowie.');
    }

    /**
     * @param  array<string, mixed>  $attachmentData
     */
    private function deliverMessage(Conversation $conversation, User $sender, ?string $body, array $attachmentData = []): Message
    {
        $other = $conversation->otherParticipantFor($sender->id);
        $spamAnalysis = $body ? $this->filterService->analyzeSpam($body, $sender) : ['is_spam' => false, 'score' => 0, 'reason' => null];

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $sender->id,
            'body' => $body,
            ...$attachmentData,
        ]);

        $nextFolder = $conversation->folder;
        $nextAccepted = (bool) $conversation->is_accepted;
        $spamScore = (int) ($conversation->spam_score ?? 0);
        $spamReason = $conversation->spam_reason;

        if ($spamAnalysis['is_spam']) {
            $nextFolder = Conversation::FOLDER_SPAM;
            $nextAccepted = false;
            $spamScore = $spamAnalysis['score'];
            $spamReason = $spamAnalysis['reason'];
        } elseif ($conversation->folder === Conversation::FOLDER_REQUESTS && $conversation->initiated_by !== null && $conversation->initiated_by !== $sender->id) {
            // Jeśli odbiorca odpowiada na prośbę, rozmowa automatycznie trafia do Odebranych
            $nextFolder = Conversation::FOLDER_INBOX;
            $nextAccepted = true;
        } elseif ($other && ! $this->filterService->hasPriorRelationship($sender->id, $other->id, $conversation)) {
            $nextFolder = Conversation::FOLDER_REQUESTS;
            $nextAccepted = false;
        } else {
            if ($conversation->folder !== Conversation::FOLDER_SPAM) {
                $nextFolder = Conversation::FOLDER_INBOX;
                $nextAccepted = true;
            }
        }

        $conversation->update([
            'last_message_at' => now(),
            'folder' => $nextFolder,
            'is_accepted' => $nextAccepted,
            'spam_score' => $spamScore,
            'spam_reason' => $spamReason,
        ]);

        if ($other && $nextFolder !== Conversation::FOLDER_SPAM) {
            NotificationService::send(
                $other->id,
                $nextFolder === Conversation::FOLDER_REQUESTS ? 'message_request' : 'new_message',
                $nextFolder === Conversation::FOLDER_REQUESTS ? 'Nowa prośba o kontakt' : 'Nowa wiadomość prywatna',
                "{$sender->name} wysłał(a) Ci wiadomość.",
                route('messages.index', ['conversation' => $conversation->id, 'folder' => $nextFolder])
            );
        }

        return $message;
    }
}
