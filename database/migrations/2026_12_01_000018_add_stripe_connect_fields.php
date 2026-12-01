<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->string('stripe_account_id', 64)->nullable()->index()->after('promoted_until');
            $table->boolean('stripe_details_submitted')->default(false)->after('stripe_account_id');
            $table->boolean('stripe_charges_enabled')->default(false)->after('stripe_details_submitted');
            $table->boolean('stripe_payouts_enabled')->default(false)->after('stripe_charges_enabled');
            $table->string('stripe_bank_last4', 8)->nullable()->after('stripe_payouts_enabled');
            $table->string('stripe_bank_name', 120)->nullable()->after('stripe_bank_last4');
            $table->timestamp('stripe_connected_at')->nullable()->after('stripe_bank_name');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('stripe_checkout_session_id', 128)->nullable()->index()->after('payment_method');
            $table->string('stripe_payment_intent_id', 128)->nullable()->after('stripe_checkout_session_id');
            $table->string('stripe_transfer_id', 128)->nullable()->after('stripe_payment_intent_id');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['stripe_checkout_session_id']);
            $table->dropColumn([
                'stripe_checkout_session_id',
                'stripe_payment_intent_id',
                'stripe_transfer_id',
            ]);
        });

        Schema::table('tutor_profiles', function (Blueprint $table) {
            $table->dropIndex(['stripe_account_id']);
            $table->dropColumn([
                'stripe_account_id',
                'stripe_details_submitted',
                'stripe_charges_enabled',
                'stripe_payouts_enabled',
                'stripe_bank_last4',
                'stripe_bank_name',
                'stripe_connected_at',
            ]);
        });
    }
};
