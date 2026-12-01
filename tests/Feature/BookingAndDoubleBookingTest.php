<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Role;
use App\Models\Subject;
use App\Models\TutorProfile;
use App\Models\TutorSubject;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SubjectAndSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingAndDoubleBookingTest extends TestCase
{
    use RefreshDatabase;

    private User $student1;

    private User $student2;

    private User $tutor;

    private Subject $subject;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolePermissionSeeder::class, SubjectAndSettingsSeeder::class]);

        $studentRole = Role::where('slug', Role::STUDENT)->firstOrFail();
        $tutorRole = Role::where('slug', Role::TUTOR)->firstOrFail();

        $this->student1 = User::factory()->create(['can_learn' => true]);
        $this->student1->roles()->attach($studentRole->id);

        $this->student2 = User::factory()->create(['can_learn' => true]);
        $this->student2->roles()->attach($studentRole->id);

        $this->tutor = User::factory()->create(['can_teach' => true, 'can_learn' => true]);
        $this->tutor->roles()->attach([$tutorRole->id, $studentRole->id]);

        $tutorProfile = TutorProfile::create([
            'user_id' => $this->tutor->id,
            'headline' => 'Korepetytor Matematyki',
            'hourly_rate' => 60.00,
            'is_visible' => true,
            'is_accepting_students' => true,
        ]);

        $this->subject = Subject::where('slug', 'matematyka')->firstOrFail();
        TutorSubject::create([
            'tutor_profile_id' => $tutorProfile->id,
            'subject_id' => $this->subject->id,
            'level' => 'szkola_srednia',
            'price_per_hour' => 60.00,
        ]);
    }

    public function test_prevents_double_booking_of_overlapping_slot(): void
    {
        $slotStart = now()->addDays(2)->setTime(17, 0)->format('Y-m-d H:i:s');

        $this->actingAs($this->student1)
            ->post(route('bookings.store'), [
                'tutor_id' => $this->tutor->id,
                'subject_id' => $this->subject->id,
                'scheduled_start_at' => $slotStart,
                'duration_minutes' => 60,
                'topic' => 'Logarytmy',
            ])
            ->assertRedirect(route('student.lessons'));

        $this->assertDatabaseCount('bookings', 1);

        // Drugi uczeń próbuje zarezerwować zachodzący termin (17:30)
        $overlappingStart = now()->addDays(2)->setTime(17, 30)->format('Y-m-d H:i:s');
        $this->actingAs($this->student2)
            ->post(route('bookings.store'), [
                'tutor_id' => $this->tutor->id,
                'subject_id' => $this->subject->id,
                'scheduled_start_at' => $overlappingStart,
                'duration_minutes' => 60,
                'topic' => 'Funkcje',
            ])
            ->assertSessionHasErrors('scheduled_start_at');

        $this->assertDatabaseCount('bookings', 1);
    }

    public function test_booking_lifecycle_confirm_complete_review_and_classroom_auth(): void
    {
        $slotStart = now()->addDays(2)->setTime(18, 0)->format('Y-m-d H:i:s');

        $this->actingAs($this->student1)->post(route('bookings.store'), [
            'tutor_id' => $this->tutor->id,
            'subject_id' => $this->subject->id,
            'scheduled_start_at' => $slotStart,
            'duration_minutes' => 60,
            'topic' => 'Funkcja kwadratowa',
        ]);

        $booking = Booking::firstOrFail();

        // Inny użytkownik nie ma dostępu do klasy wirtualnej
        $this->actingAs($this->student2)
            ->get(route('classroom.show', $booking->classroom_token))
            ->assertStatus(403);

        // Korepetytor potwierdza i kończy lekcję
        $this->actingAs($this->tutor)->post(route('bookings.confirm', $booking->id))->assertRedirect();
        $this->actingAs($this->student1)->get(route('classroom.show', $booking->classroom_token))->assertStatus(200);
        $this->actingAs($this->tutor)->post(route('bookings.complete', $booking->id))->assertRedirect();

        // Uczeń wystawia opinię
        $this->actingAs($this->student1)->post(route('bookings.review', $booking->id), [
            'rating' => 5,
            'comment' => 'Świetna lekcja, polecam każdemu!',
        ])->assertRedirect();

        $this->tutor->refresh();
        $this->assertEquals(5.00, (float) $this->tutor->tutorProfile->rating_avg);
        $this->assertEquals(1, $this->tutor->tutorProfile->reviews_count);
        $this->assertEquals(1, $this->tutor->tutorProfile->lessons_completed_count);
    }
}
