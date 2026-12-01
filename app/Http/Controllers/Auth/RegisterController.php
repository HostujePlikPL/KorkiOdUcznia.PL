<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\TutorProfile;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class RegisterController extends Controller
{
    public function create(Request $request): Response
    {
        return Inertia::render('Auth/Register', [
            'defaultMode' => $request->query('role') === 'tutor' ? 'tutor' : 'student',
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
            'account_mode' => ['required', 'in:student,tutor,both'],
            'date_of_birth' => ['required', 'date', 'before:today', 'after:1940-01-01'],
            'guardian_email' => ['nullable', 'email', 'max:150'],
            'school_type' => ['nullable', 'string', 'max:64'],
            'grade_level' => ['nullable', 'string', 'max:64'],
            'accept_terms' => ['accepted'],
        ], [
            'accept_terms.accepted' => 'Musisz zaakceptować regulamin platformy i politykę RODO.',
        ]);

        $age = Carbon::parse($validated['date_of_birth'])->age;
        $isMinor = $age < 18;

        if ($isMinor && empty($validated['guardian_email'])) {
            return back()->withErrors([
                'guardian_email' => 'Dla osób poniżej 18 roku życia wymagany jest adres e-mail rodzica lub opiekuna prawnego.',
            ])->withInput();
        }

        $user = DB::transaction(function () use ($validated, $isMinor) {
            $canLearn = in_array($validated['account_mode'], ['student', 'both'], true);
            $canTeach = in_array($validated['account_mode'], ['tutor', 'both'], true);

            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'date_of_birth' => $validated['date_of_birth'],
                'is_minor' => $isMinor,
                'guardian_consent_status' => $isMinor ? 'pending' : 'not_required',
                'guardian_email' => $isMinor ? $validated['guardian_email'] : null,
                'can_learn' => $canLearn,
                'can_teach' => $canTeach,
                'is_active' => true,
                'last_login_at' => now(),
            ]);

            $roleSlugs = [];
            if ($canLearn) {
                $roleSlugs[] = Role::STUDENT;
            }
            if ($canTeach) {
                $roleSlugs[] = Role::TUTOR;
            }

            $roleIds = Role::whereIn('slug', $roleSlugs)->pluck('id')->all();
            $user->roles()->sync($roleIds);

            UserProfile::create([
                'user_id' => $user->id,
                'school_type' => $validated['school_type'] ?? null,
                'grade_level' => $validated['grade_level'] ?? null,
                'allow_direct_messages' => true,
                'show_age_publicly' => false,
            ]);

            if ($canTeach) {
                TutorProfile::create([
                    'user_id' => $user->id,
                    'headline' => 'Uczeń-korepetytor na KorkiOdUcznia.pl',
                    'hourly_rate' => 50.00,
                    'is_visible' => true,
                    'is_accepting_students' => true,
                    'verification_status' => 'pending',
                ]);
            }

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        ActivityLogger::logUser($user, 'auth.register', 'Utworzono nowe konto na platformie.', [
            'mode' => $validated['account_mode'],
            'is_minor' => $isMinor,
        ], $request);

        NotificationService::send(
            $user,
            'welcome',
            'Witaj na KorkiOdUcznia.pl!',
            $isMinor
                ? 'Twoje konto zostało utworzone. Pamiętaj o potwierdzeniu zgody opiekuna w ustawieniach konta.'
                : 'Twoje konto jest gotowe! Uzupełnij profil i zacznij naukę lub udzielanie korepetycji.',
            route('account.settings')
        );

        if ($user->can_teach && ! $user->can_learn) {
            return redirect()->route('tutor.dashboard')->with('success', 'Konto korepetytora zostało utworzone!');
        }

        return redirect()->route('student.dashboard')->with('success', 'Witaj na KorkiOdUcznia.pl! Twoje konto jest gotowe.');
    }
}
