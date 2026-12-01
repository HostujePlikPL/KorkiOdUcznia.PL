<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TutorProfile;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminTutorController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');
        $verifiedFilter = $request->query('verified');

        $query = TutorProfile::query()
            ->with(['user.profile', 'tutorSubjects.subject'])
            ->orderByDesc('created_at');

        if ($search) {
            $query->whereHas('user', fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }

        if ($verifiedFilter === '1') {
            $query->where('is_verified', true);
        } elseif ($verifiedFilter === '0') {
            $query->where('is_verified', false);
        }

        $tutors = $query->paginate(15)->withQueryString()->through(fn (TutorProfile $tp) => [
            'id' => $tp->id,
            'user_id' => $tp->user_id,
            'name' => $tp->user->name,
            'email' => $tp->user->email,
            'avatar_url' => $tp->user->avatar_url,
            'headline' => $tp->headline,
            'hourly_rate' => (float) $tp->hourly_rate,
            'rating_avg' => (float) $tp->rating_avg,
            'reviews_count' => $tp->reviews_count,
            'lessons_completed_count' => $tp->lessons_completed_count,
            'is_verified' => $tp->is_verified,
            'is_visible' => $tp->is_visible,
            'subjects' => $tp->tutorSubjects->map(fn ($ts) => $ts->subject->name)->unique()->values()->all(),
        ]);

        return Inertia::render('Admin/Tutors/Index', [
            'tutors' => $tutors,
            'filters' => ['search' => $search ?? '', 'verified' => $verifiedFilter ?? ''],
        ]);
    }

    public function toggleVerify(Request $request, TutorProfile $tutorProfile): RedirectResponse
    {
        $next = ! $tutorProfile->is_verified;
        $tutorProfile->update([
            'is_verified' => $next,
            'verification_status' => $next ? 'verified' : 'pending',
            'verified_at' => $next ? now() : null,
            'verified_by' => $next ? $request->user()->id : null,
        ]);

        ActivityLogger::logAdmin(
            $request->user(),
            $next ? 'tutor.verified' : 'tutor.unverified',
            ($next ? 'Zweryfikowano' : 'Cofnięto weryfikację')." profilu korepetytora {$tutorProfile->user->name}.",
            User::class,
            $tutorProfile->user_id,
            [],
            $request
        );

        if ($next) {
            NotificationService::send(
                $tutorProfile->user_id,
                'tutor_verified',
                'Twój profil korepetytora został zweryfikowany!',
                'Otrzymałeś odznakę zweryfikowanego korepetytora w KorkiOdUcznia.pl.',
                route('tutor.dashboard')
            );
        }

        return back()->with('success', $next ? 'Profil został zweryfikowany.' : 'Cofnięto weryfikację profilu.');
    }

    public function toggleVisibility(Request $request, TutorProfile $tutorProfile): RedirectResponse
    {
        $next = ! $tutorProfile->is_visible;
        $tutorProfile->update(['is_visible' => $next]);

        ActivityLogger::logAdmin(
            $request->user(),
            $next ? 'tutor.shown' : 'tutor.hidden',
            ($next ? 'Przywrócono widoczność' : 'Ukryto')." profilu korepetytora {$tutorProfile->user->name}.",
            User::class,
            $tutorProfile->user_id,
            [],
            $request
        );

        return back()->with('info', $next ? 'Profil jest teraz widoczny w katalogu.' : 'Profil został ukryty w katalogu.');
    }
}
