<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_code', 32)->unique();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('tutor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->restrictOnDelete();
            $table->dateTime('scheduled_start_at');
            $table->dateTime('scheduled_end_at');
            $table->unsignedSmallInteger('duration_minutes');
            $table->decimal('hourly_rate_snapshot', 8, 2);
            $table->decimal('total_price_snapshot', 8, 2);
            $table->string('status', 32)->default('pending'); // pending, confirmed, cancelled, completed, no_show
            $table->string('topic', 200)->nullable();
            $table->text('student_notes')->nullable();
            $table->text('tutor_notes')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('rescheduled_from_id')->nullable()->constrained('bookings')->nullOnDelete();
            $table->string('classroom_token', 64)->unique();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['tutor_id', 'scheduled_start_at', 'scheduled_end_at', 'status'], 'bookings_tutor_slot_idx');
            $table->index(['student_id', 'status', 'scheduled_start_at'], 'bookings_student_status_idx');
            $table->index('status');
        });

        Schema::create('booking_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings')->cascadeOnDelete();
            $table->string('from_status', 32)->nullable();
            $table->string('to_status', 32);
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('note', 500)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['booking_id', 'created_at']);
        });

        Schema::create('classroom_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->unique()->constrained('bookings')->cascadeOnDelete();
            $table->longText('shared_notes')->nullable();
            $table->longText('whiteboard_data')->nullable();
            $table->string('webrtc_provider', 64)->default('standby');
            $table->string('webrtc_room_id', 120)->nullable();
            $table->boolean('recording_enabled')->default(false);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('classroom_sessions');
        Schema::dropIfExists('booking_status_history');
        Schema::dropIfExists('bookings');
    }
};
