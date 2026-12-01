<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\PlatformNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $notifications = PlatformNotification::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->paginate(15)
            ->through(fn (PlatformNotification $n) => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'body' => $n->body,
                'action_url' => $n->action_url,
                'is_read' => $n->read_at !== null,
                'created_at' => $n->created_at->format('d.m.Y H:i'),
            ]);

        return Inertia::render('Notifications/Index', [
            'notifications' => $notifications,
        ]);
    }

    public function live(Request $request): JsonResponse
    {
        $user = $request->user();

        $unreadNotifications = $user->platformNotifications()->whereNull('read_at')->count();
        $recentNotifications = $user->platformNotifications()
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn ($n) => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'body' => $n->body,
                'action_url' => $n->action_url,
                'is_read' => $n->read_at !== null,
                'created_at' => $n->created_at->diffForHumans(),
            ])
            ->all();

        $unreadMessages = Message::query()
            ->whereNull('read_at')
            ->where('sender_id', '!=', $user->id)
            ->whereHas('conversation', function ($q) use ($user) {
                $q->where('folder', '!=', Conversation::FOLDER_SPAM)
                    ->where(function ($pq) use ($user) {
                        $pq->where('participant_one_id', $user->id)
                            ->orWhere('participant_two_id', $user->id);
                    });
            })
            ->count();

        $pendingTutorBookings = $user->can_teach
            ? Booking::where('tutor_id', $user->id)->where('status', Booking::STATUS_PENDING)->count()
            : 0;

        $messageRequestsCount = Conversation::query()
            ->where('folder', Conversation::FOLDER_REQUESTS)
            ->where('initiated_by', '!=', $user->id)
            ->where(fn ($q) => $q->where('participant_one_id', $user->id)->orWhere('participant_two_id', $user->id))
            ->count();

        return response()->json([
            'unread_notifications_count' => $unreadNotifications,
            'recent_notifications' => $recentNotifications,
            'unread_messages_count' => $unreadMessages,
            'pending_tutor_bookings_count' => $pendingTutorBookings,
            'message_requests_count' => $messageRequestsCount,
        ]);
    }

    public function markRead(Request $request, PlatformNotification $notification): RedirectResponse
    {
        abort_unless($notification->user_id === $request->user()->id, 403);
        $notification->update(['read_at' => now()]);

        return back();
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        PlatformNotification::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return back()->with('success', 'Wszystkie powiadomienia oznaczono jako przeczytane.');
    }
}
