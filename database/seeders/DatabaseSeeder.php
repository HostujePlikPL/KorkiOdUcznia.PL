<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            SubjectAndSettingsSeeder::class,
            UserAndTutorSeeder::class,
            MarketplaceActivitySeeder::class,
            AdPlacementSeeder::class,
            ForumAndBlogSeeder::class,
            BadgeSeeder::class,
            TaskSetSeeder::class,
        ]);
    }
}
