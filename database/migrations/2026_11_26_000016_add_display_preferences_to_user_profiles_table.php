<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_profiles', function (Blueprint $table) {
            $table->string('theme', 16)->default('light')->after('accent_color');
            $table->unsignedSmallInteger('ui_scale')->default(108)->after('theme');
            $table->string('locale', 8)->default('pl')->after('ui_scale');
            $table->boolean('reduced_motion')->default(false)->after('locale');
        });
    }

    public function down(): void
    {
        Schema::table('user_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'theme',
                'ui_scale',
                'locale',
                'reduced_motion',
            ]);
        });
    }
};
