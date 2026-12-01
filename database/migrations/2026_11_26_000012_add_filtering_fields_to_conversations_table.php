<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->string('folder', 32)->default('inbox')->after('booking_id'); // inbox, requests, spam
            $table->boolean('is_accepted')->default(true)->after('folder');
            $table->foreignId('initiated_by')->nullable()->after('is_accepted')->constrained('users')->nullOnDelete();
            $table->unsignedSmallInteger('spam_score')->default(0)->after('initiated_by');
            $table->string('spam_reason', 255)->nullable()->after('spam_score');

            $table->index(['folder', 'last_message_at']);
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropIndex(['folder', 'last_message_at']);
            $table->dropConstrainedForeignId('initiated_by');
            $table->dropColumn(['folder', 'is_accepted', 'spam_score', 'spam_reason']);
        });
    }
};
