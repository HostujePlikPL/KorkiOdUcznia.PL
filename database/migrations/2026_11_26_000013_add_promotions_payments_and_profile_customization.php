<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_profiles', function (Blueprint $table) {
            $table->string('cover_path')->nullable()->after('avatar_path');
            $table->string('tagline', 140)->nullable()->after('cover_path');
            $table->string('instagram_url')->nullable()->after('timezone');
            $table->string('tiktok_url')->nullable()->after('instagram_url');
            $table->string('youtube_url')->nullable()->after('tiktok_url');
            $table->string('discord_handle', 100)->nullable()->after('youtube_url');
            $table->string('website_url')->nullable()->after('discord_handle');
            $table->json('interests')->nullable()->after('website_url');
            $table->string('accent_color', 32)->default('#2563EB')->after('interests');
        });

        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->boolean('is_promoted')->default(false)->after('is_accepting_students');
            $table->string('promotion_plan', 32)->nullable()->after('is_promoted');
            $table->timestamp('promoted_until')->nullable()->after('promotion_plan');

            $table->index(['is_promoted', 'promoted_until']);
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->string('payment_status', 32)->default('unpaid')->after('total_price_snapshot'); // unpaid, paid
            $table->timestamp('paid_at')->nullable()->after('payment_status');
            $table->decimal('tip_amount', 8, 2)->default(0.00)->after('paid_at');
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_code', 32)->unique();
            $table->foreignId('booking_id')->nullable()->constrained('bookings')->nullOnDelete();
            $table->foreignId('payer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('recipient_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type', 32)->index(); // lesson, tip, promotion
            $table->decimal('amount_pln', 8, 2);
            $table->decimal('platform_fee_pln', 8, 2)->default(0.00);
            $table->decimal('net_amount_pln', 8, 2);
            $table->string('payment_method', 32)->default('local_blik_sim');
            $table->string('status', 32)->default('paid'); // paid, pending, refunded
            $table->string('note', 500)->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->index(['recipient_id', 'type', 'status']);
            $table->index(['payer_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['payment_status', 'paid_at', 'tip_amount']);
        });

        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->dropIndex(['is_promoted', 'promoted_until']);
            $table->dropColumn(['is_promoted', 'promotion_plan', 'promoted_until']);
        });

        Schema::table('user_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'cover_path',
                'tagline',
                'instagram_url',
                'tiktok_url',
                'youtube_url',
                'discord_handle',
                'website_url',
                'interests',
                'accent_color',
            ]);
        });
    }
};
