<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tutor_availability', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tutor_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week')->nullable(); // 1 (Pon) - 7 (Ndz)
            $table->date('specific_date')->nullable();
            $table->time('start_time');
            $table->time('end_time');
            $table->boolean('is_recurring')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['tutor_id', 'is_active', 'day_of_week']);
            $table->index(['tutor_id', 'specific_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tutor_availability');
    }
};
