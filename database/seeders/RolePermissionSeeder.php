<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            Role::STUDENT => ['name' => 'Uczeń', 'description' => 'Może uczyć się, rezerwować lekcje i zadawać pytania w społeczności.'],
            Role::TUTOR => ['name' => 'Korepetytor', 'description' => 'Może prowadzić korepetycje, ustalać grafik i odpowiadać uczniom.'],
            Role::MODERATOR => ['name' => 'Moderator', 'description' => 'Moderuje społeczność, zgłoszenia i profile (bez dostępu do finansów).'],
            Role::ADMIN => ['name' => 'Administrator', 'description' => 'Zarządza użytkownikami, korepetytorami, rezerwacjami i ustawieniami.'],
            Role::SUPER_ADMIN => ['name' => 'Super Admin', 'description' => 'Pełny dostęp do całej platformy i zarządzania rolami administracyjnymi.'],
        ];

        $roleModels = [];
        foreach ($roles as $slug => $data) {
            $roleModels[$slug] = Role::updateOrCreate(
                ['slug' => $slug],
                ['name' => $data['name'], 'description' => $data['description'], 'is_system' => true]
            );
        }

        $permissions = [
            ['slug' => 'admin.access', 'name' => 'Dostęp do panelu admina', 'group' => 'admin'],
            ['slug' => 'users.view', 'name' => 'Przeglądanie użytkowników', 'group' => 'users'],
            ['slug' => 'users.manage', 'name' => 'Edycja i blokowanie użytkowników', 'group' => 'users'],
            ['slug' => 'users.roles', 'name' => 'Zmiana ról użytkowników', 'group' => 'users'],
            ['slug' => 'tutors.manage', 'name' => 'Weryfikacja i moderacja korepetytorów', 'group' => 'tutors'],
            ['slug' => 'bookings.manage', 'name' => 'Zarządzanie rezerwacjami', 'group' => 'bookings'],
            ['slug' => 'community.moderate', 'name' => 'Moderacja pytań, odpowiedzi i komentarzy', 'group' => 'community'],
            ['slug' => 'subjects.manage', 'name' => 'Zarządzanie przedmiotami i kategoriami', 'group' => 'subjects'],
            ['slug' => 'reports.manage', 'name' => 'Rozpatrywanie zgłoszeń', 'group' => 'reports'],
            ['slug' => 'settings.manage', 'name' => 'Edycja ustawień platformy', 'group' => 'settings'],
            ['slug' => 'finance.view', 'name' => 'Dostęp do danych finansowych i prowizji', 'group' => 'finance'],
            ['slug' => 'logs.view', 'name' => 'Przeglądanie dziennika aktywności adminów', 'group' => 'logs'],
        ];

        $permModels = [];
        foreach ($permissions as $perm) {
            $permModels[$perm['slug']] = Permission::updateOrCreate(
                ['slug' => $perm['slug']],
                ['name' => $perm['name'], 'group' => $perm['group']]
            );
        }

        // Moderator: brak uprawnień finansowych i zarządzania rolami / ustawieniami
        $roleModels[Role::MODERATOR]->permissions()->sync([
            $permModels['admin.access']->id,
            $permModels['users.view']->id,
            $permModels['tutors.manage']->id,
            $permModels['community.moderate']->id,
            $permModels['reports.manage']->id,
            $permModels['logs.view']->id,
        ]);

        // Administrator: pełne zarządzanie operacyjne poza rolami systemowymi (lub włącznie z ustawieniami i finansami)
        $roleModels[Role::ADMIN]->permissions()->sync([
            $permModels['admin.access']->id,
            $permModels['users.view']->id,
            $permModels['users.manage']->id,
            $permModels['tutors.manage']->id,
            $permModels['bookings.manage']->id,
            $permModels['community.moderate']->id,
            $permModels['subjects.manage']->id,
            $permModels['reports.manage']->id,
            $permModels['settings.manage']->id,
            $permModels['finance.view']->id,
            $permModels['logs.view']->id,
        ]);

        // Super Admin: wszystkie uprawnienia
        $roleModels[Role::SUPER_ADMIN]->permissions()->sync(
            collect($permModels)->pluck('id')->all()
        );
    }
}
