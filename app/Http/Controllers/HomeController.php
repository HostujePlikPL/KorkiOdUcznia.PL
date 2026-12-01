<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Question;
use App\Models\Review;
use App\Models\Subject;
use App\Models\User;
use App\Services\TutorCardFormatter;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(Request $request): Response
    {
        $favoriteIds = $request->user()
            ? $request->user()->favorites()->pluck('tutor_id')->all()
            : [];

        $subjects = Subject::query()
            ->where('is_active', true)
            ->withCount(['tutorSubjects as tutors_count' => function ($q) {
                $q->whereHas('tutorProfile', fn ($tp) => $tp->where('is_visible', true));
            }])
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Subject $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'slug' => $s->slug,
                'icon' => $s->icon,
                'color' => $s->color,
                'description' => $s->description,
                'tutors_count' => $s->tutors_count,
            ]);

        $featuredTutors = User::query()
            ->where('is_active', true)
            ->where('is_banned', false)
            ->where('can_teach', true)
            ->whereHas('tutorProfile', fn ($q) => $q->where('is_visible', true)->where('is_accepting_students', true))
            ->with(['profile', 'badges', 'tutorProfile.tutorSubjects.subject', 'availabilities' => fn ($q) => $q->where('is_active', true)])
            ->get()
            ->sortByDesc(fn (User $u) => ($u->tutorProfile?->isActivelyPromoted() ? 1000 : 0) + ($u->tutorProfile?->is_verified ? 100 : 0) + (float) ($u->tutorProfile?->rating_avg ?? 0))
            ->take(6)
            ->values()
            ->map(fn (User $tutor) => TutorCardFormatter::format($tutor, $favoriteIds));

        $recentQuestions = Question::query()
            ->where('status', '!=', 'hidden')
            ->with(['user.profile', 'subject'])
            ->orderByDesc('created_at')
            ->limit(3)
            ->get()
            ->map(fn (Question $q) => [
                'id' => $q->id,
                'title' => $q->title,
                'slug' => $q->slug,
                'status' => $q->status,
                'answers_count' => $q->answers_count,
                'subject_name' => $q->subject->name,
                'subject_color' => $q->subject->color,
                'author_name' => $q->user->name,
                'created_at' => $q->created_at->diffForHumans(),
            ]);

        $reviews = Review::query()
            ->where('is_visible', true)
            ->where('rating', '>=', 4)
            ->with(['student.profile', 'tutor', 'booking.subject'])
            ->orderByDesc('created_at')
            ->limit(3)
            ->get()
            ->map(fn (Review $r) => [
                'id' => $r->id,
                'rating' => $r->rating,
                'comment' => $r->comment,
                'student_name' => $r->student->name,
                'student_avatar' => $r->student->avatar_url,
                'tutor_name' => $r->tutor->name,
                'subject_name' => $r->booking?->subject?->name ?? 'Korepetycje',
            ]);

        $stats = [
            'tutors_count' => User::where('can_teach', true)->where('is_active', true)->count(),
            'students_count' => User::where('can_learn', true)->where('is_active', true)->count(),
            'lessons_count' => Booking::where('status', Booking::STATUS_COMPLETED)->count(),
            'questions_count' => Question::where('status', '!=', 'hidden')->count(),
        ];

        return Inertia::render('Home', [
            'subjects' => $subjects,
            'featuredTutors' => $featuredTutors,
            'recentQuestions' => $recentQuestions,
            'reviews' => $reviews,
            'stats' => $stats,
        ]);
    }
}
