<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('avatar_path')->nullable();
            $table->text('bio')->nullable();
            $table->string('school_type', 64)->nullable();
            $table->string('grade_level', 64)->nullable();
            $table->string('city', 100)->nullable();
            $table->string('timezone', 64)->default('Europe/Warsaw');
            $table->boolean('show_age_publicly')->default(false);
            $table->boolean('allow_direct_messages')->default(true);
            $table->string('profile_visibility', 32)->default('public');
            $table->unsignedInteger('activity_streak')->default(0);
            $table->timestamps();
        });

        Schema::create('tutor_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('headline', 180)->nullable();
            $table->text('bio')->nullable();
            $table->text('teaching_style')->nullable();
            $table->decimal('hourly_rate', 8, 2)->default(50.00);
            $table->unsignedSmallInteger('min_lesson_duration')->default(45);
            $table->unsignedSmallInteger('max_lesson_duration')->default(120);
            $table->json('education_levels')->nullable();
            $table->boolean('is_verified')->default(false);
            $table->string('verification_status', 32)->default('pending');
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_visible')->default(true);
            $table->boolean('is_accepting_students')->default(true);
            $table->decimal('rating_avg', 3, 2)->default(0.00);
            $table->unsignedInteger('reviews_count')->default(0);
            $table->unsignedInteger('lessons_completed_count')->default(0);
            $table->timestamps();

            $table->index(['is_visible', 'is_accepting_students']);
            $table->index('is_verified');
            $table->index('hourly_rate');
            $table->index('rating_avg');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tutor_profiles');
        Schema::dropIfExists('user_profiles');
    }
};
