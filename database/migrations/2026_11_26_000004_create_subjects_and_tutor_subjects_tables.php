<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('slug', 120)->unique();
            $table->string('icon', 64)->default('BookOpen');
            $table->string('color', 32)->default('#2563EB');
            $table->string('description', 255)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['is_active', 'sort_order']);
        });

        Schema::create('tutor_subjects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tutor_profile_id')->constrained('tutor_profiles')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->restrictOnDelete();
            $table->string('level', 64)->default('szkola_srednia');
            $table->decimal('price_per_hour', 8, 2)->nullable();
            $table->string('description', 300)->nullable();
            $table->timestamps();

            $table->unique(['tutor_profile_id', 'subject_id', 'level']);
            $table->index(['subject_id', 'level']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tutor_subjects');
        Schema::dropIfExists('subjects');
    }
};
