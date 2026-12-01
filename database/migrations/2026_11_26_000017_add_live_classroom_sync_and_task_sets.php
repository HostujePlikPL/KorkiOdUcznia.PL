<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('classroom_sessions', function (Blueprint $table) {
            $table->boolean('board_locked')->default(false)->after('recording_enabled');
            $table->unsignedInteger('board_version')->default(1)->after('board_locked');
            $table->json('prepared_tasks')->nullable()->after('lesson_checklist');
            $table->json('rtc_state')->nullable()->after('prepared_tasks');
        });

        Schema::create('task_sets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title', 160);
            $table->string('level', 40)->default('szkola_srednia');
            $table->string('category', 80)->default('Powtórka i zadania');
            $table->text('description')->nullable();
            $table->json('tasks');
            $table->boolean('is_public')->default(true);
            $table->timestamps();

            $table->index(['subject_id', 'level']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_sets');

        Schema::table('classroom_sessions', function (Blueprint $table) {
            $table->dropColumn([
                'board_locked',
                'board_version',
                'prepared_tasks',
                'rtc_state',
            ]);
        });
    }
};
