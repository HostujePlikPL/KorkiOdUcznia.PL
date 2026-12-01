<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ad_placements', function (Blueprint $table) {
            $table->id();
            $table->string('title', 160);
            $table->string('slot_key', 64)->index(); // home_banner, marketplace_sidebar, community_feed, student_dashboard
            $table->string('ad_type', 32)->default('internal_promo'); // internal_promo, custom_html
            $table->string('badge_text', 60)->default('Reklama');
            $table->text('description')->nullable();
            $table->string('cta_text', 60)->default('Sprawdź ofertę');
            $table->string('target_url', 500)->nullable();
            $table->string('image_path')->nullable();
            $table->longText('custom_html')->nullable();
            $table->string('accent_color', 32)->default('#2563EB');
            $table->unsignedBigInteger('impressions_count')->default(0);
            $table->unsignedBigInteger('clicks_count')->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();

            $table->index(['slot_key', 'is_active', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ad_placements');
    }
};
