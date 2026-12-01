<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Subject;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminSubjectController extends Controller
{
    public function index(): Response
    {
        $subjects = Subject::query()
            ->withCount(['tutorSubjects', 'questions', 'bookings'])
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Subject $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'slug' => $s->slug,
                'icon' => $s->icon,
                'color' => $s->color,
                'description' => $s->description ?? '',
                'sort_order' => $s->sort_order,
                'is_active' => $s->is_active,
                'in_use_count' => $s->tutor_subjects_count + $s->questions_count + $s->bookings_count,
            ]);

        return Inertia::render('Admin/Subjects/Index', [
            'subjects' => $subjects,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'icon' => ['required', 'string', 'max:64'],
            'color' => ['required', 'string', 'max:32'],
            'description' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:999'],
        ]);

        $subject = Subject::create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']).'-'.Str::lower(Str::random(3)),
            'icon' => $validated['icon'],
            'color' => $validated['color'],
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'],
            'is_active' => true,
        ]);

        ActivityLogger::logAdmin($request->user(), 'subject.created', "Dodano przedmiot: {$subject->name}.", Subject::class, $subject->id, [], $request);

        return back()->with('success', "Przedmiot „{$subject->name}” został dodany.");
    }

    public function update(Request $request, Subject $subject): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'icon' => ['required', 'string', 'max:64'],
            'color' => ['required', 'string', 'max:32'],
            'description' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:999'],
            'is_active' => ['boolean'],
        ]);

        $subject->update([
            'name' => $validated['name'],
            'icon' => $validated['icon'],
            'color' => $validated['color'],
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        ActivityLogger::logAdmin($request->user(), 'subject.updated', "Zaktualizowano przedmiot: {$subject->name}.", Subject::class, $subject->id, [], $request);

        return back()->with('success', 'Przedmiot został zaktualizowany.');
    }

    public function destroy(Request $request, Subject $subject): RedirectResponse
    {
        $inUse = $subject->tutorSubjects()->exists()
            || $subject->questions()->exists()
            || $subject->bookings()->exists();

        if ($inUse) {
            return back()->with('error', 'Nie można usunąć przedmiotu, który jest już używany przez korepetytorów, pytania lub rezerwacje.');
        }

        $name = $subject->name;
        $id = $subject->id;
        $subject->delete();

        ActivityLogger::logAdmin($request->user(), 'subject.deleted', "Usunięto nieużywany przedmiot: {$name}.", Subject::class, $id, [], $request);

        return back()->with('info', "Usunięto przedmiot „{$name}”.");
    }
}
