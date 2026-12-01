<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('password');
            $table->boolean('is_banned')->default(false)->after('is_active');
            $table->text('ban_reason')->nullable()->after('is_banned');
            $table->timestamp('banned_at')->nullable()->after('ban_reason');
            $table->timestamp('last_login_at')->nullable()->after('banned_at');
            $table->date('date_of_birth')->nullable()->after('last_login_at');
            $table->boolean('is_minor')->default(false)->after('date_of_birth');
            $table->string('guardian_consent_status', 32)->default('not_required')->after('is_minor');
            $table->string('guardian_email')->nullable()->after('guardian_consent_status');
            $table->timestamp('guardian_consented_at')->nullable()->after('guardian_email');
            $table->unsignedBigInteger('points')->default(0)->after('guardian_consented_at');
            $table->boolean('can_learn')->default(true)->after('points');
            $table->boolean('can_teach')->default(false)->after('can_learn');
            $table->softDeletes();

            $table->index(['is_active', 'is_banned']);
            $table->index('points');
            $table->index('is_minor');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['is_active', 'is_banned']);
            $table->dropIndex(['points']);
            $table->dropIndex(['is_minor']);
            $table->dropSoftDeletes();
            $table->dropColumn([
                'is_active',
                'is_banned',
                'ban_reason',
                'banned_at',
                'last_login_at',
                'date_of_birth',
                'is_minor',
                'guardian_consent_status',
                'guardian_email',
                'guardian_consented_at',
                'points',
                'can_learn',
                'can_teach',
            ]);
        });
    }
};
