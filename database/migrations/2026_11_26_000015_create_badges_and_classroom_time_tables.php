<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('badges', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 64)->unique();
            $table->string('name', 80);
            $table->string('description', 255);
            $table->string('icon', 40)->default('Award');
            $table->string('color', 16)->default('#2563EB');
            $table->string('category', 32)->default('special'); // special, tenure, tutoring, learning, community
            $table->string('rarity', 24)->default('rare'); // legendary, epic, rare, common
            $table->boolean('is_automatic')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('user_badges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('badge_id')->constrained('badges')->cascadeOnDelete();
            $table->timestamp('awarded_at')->nullable();
            $table->foreignId('awarded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('note', 200)->nullable();
            $table->boolean('is_featured')->default(true);
            $table->timestamps();

            $table->unique(['user_id', 'badge_id']);
            $table->index(['user_id', 'is_featured']);
        });

        Schema::table('classroom_sessions', function (Blueprint $table) {
            $table->json('agenda_items')->nullable()->after('whiteboard_data');
            $table->json('timer_state')->nullable()->after('agenda_items');
            $table->json('lesson_checklist')->nullable()->after('timer_state');
            $table->text('homework_notes')->nullable()->after('shared_notes');
        });

        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->unsignedSmallInteger('response_time_minutes')->default(15)->after('max_lesson_duration');
            $table->unsignedSmallInteger('break_between_lessons_minutes')->default(10)->after('response_time_minutes');
            $table->json('lesson_formats')->nullable()->after('teaching_style');
            $table->string('achievements_highlight', 160)->nullable()->after('headline');
        });
    }

    public function down(): void
    {
        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'response_time_minutes',
                'break_between_lessons_minutes',
                'lesson_formats',
                'achievements_highlight',
            ]);
        });

        Schema::table('classroom_sessions', function (Blueprint $table) {
            $table->dropColumn([
                'agenda_items',
                'timer_state',
                'lesson_checklist',
                'homework_notes',
            ]);
        });

        Schema::dropIfExists('user_badges');
        Schema::dropIfExists('badges');
    }
};
