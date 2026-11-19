<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Registrira module, ki so imeli poti in strani, niso pa imeli zapisov v
 * tabelah modules/permissions/navigation_items, doda manjkajoči skupini menija,
 * popravi URL nadzorne plošče in superadmin vlogi dodeli vsa dovoljenja.
 *
 * Migracija je idempotentna: obstoječih zapisov ne podvaja.
 */
return new class extends Migration
{
    /** @var array<string, array{web_root: string, description: string}> */
    private array $modules = [
        'employee-list' => ['web_root' => 'employee-list', 'description' => 'Seznam zaposlenih'],
        'codebook-departments' => ['web_root' => 'codebook/departments', 'description' => 'Šifrant oddelkov'],
        'codebook-job-titles' => ['web_root' => 'codebook/job-titles', 'description' => 'Šifrant delovnih mest'],
        'equipment-types' => ['web_root' => 'equipment/types', 'description' => 'Tipi opreme'],
        'equipment-vehicles' => ['web_root' => 'equipment/vehicles', 'description' => 'Vozila'],
        'job-planning-projects' => ['web_root' => 'job-planning/projects', 'description' => 'Projekti'],
        'job-planning-tasks' => ['web_root' => 'job-planning/tasks', 'description' => 'Naloge'],
    ];

    /** @var array<string, array{label: string, sort_order: int}> */
    private array $configs = [
        'main_planiranje_1776020639' => ['label' => 'Planiranje', 'sort_order' => 1],
        'main_delo_1776020608' => ['label' => 'Prisotnost', 'sort_order' => 2],
    ];

    private string $codebookTitle = 'Šifranti';

    public function up(): void
    {
        $now = now();

        foreach ($this->configs as $type => $config) {
            if (! DB::table('navigation_configs')->where('type', $type)->exists()) {
                DB::table('navigation_configs')->insert([
                    'type' => $type,
                    'group' => 'main',
                    'label' => $config['label'],
                    'sort_order' => $config['sort_order'],
                    'is_visible' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        foreach ($this->modules as $name => $module) {
            if (! DB::table('modules')->where('name', $name)->exists()) {
                DB::table('modules')->insert([
                    'name' => $name,
                    'web_root' => $module['web_root'],
                    'description' => $module['description'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            foreach (['view', 'create', 'edit', 'delete'] as $action) {
                $slug = "{$name}.{$action}";
                if (! DB::table('permissions')->where('slug', $slug)->exists()) {
                    DB::table('permissions')->insert([
                        'name' => ucfirst($action).' '.$name,
                        'slug' => $slug,
                        'module' => $name,
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }

        $codebookParentId = DB::table('navigation_items')
            ->where('type', 'settings')
            ->whereNull('url')
            ->where('title_key', $this->codebookTitle)
            ->value('id');

        if (! $codebookParentId) {
            $codebookParentId = DB::table('navigation_items')->insertGetId([
                'parent_id' => null,
                'type' => 'settings',
                'title_key' => $this->codebookTitle,
                'url' => null,
                'icon' => 'BookOpen',
                'sort_order' => 5,
                'is_active' => true,
                'permission' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $items = [
            ['type' => 'main', 'title_key' => 'Zaposleni', 'url' => '/employee-list', 'icon' => 'Users', 'sort_order' => 2, 'permission' => 'employee-list.view'],
            ['type' => 'main', 'title_key' => 'Članki', 'url' => '/articles', 'icon' => 'Newspaper', 'sort_order' => 3, 'permission' => 'articles.view'],
            ['type' => 'main_planiranje_1776020639', 'title_key' => 'Projekti', 'url' => '/job-planning/projects', 'icon' => 'FolderKanban', 'sort_order' => 3, 'permission' => 'job-planning-projects.view'],
            ['type' => 'main_planiranje_1776020639', 'title_key' => 'Naloge', 'url' => '/job-planning/tasks', 'icon' => 'ListTodo', 'sort_order' => 4, 'permission' => 'job-planning-tasks.view'],
            ['type' => 'main_planiranje_1776020639', 'title_key' => 'Vozila', 'url' => '/equipment/vehicles', 'icon' => 'Truck', 'sort_order' => 5, 'permission' => 'equipment-vehicles.view'],
            ['type' => 'settings', 'title_key' => 'Revizijski dnevnik', 'url' => '/audit-log', 'icon' => 'History', 'sort_order' => 6, 'permission' => 'audit_logs.view'],
            ['type' => 'settings', 'parent_id' => $codebookParentId, 'title_key' => 'Oddelki', 'url' => '/codebook/departments', 'icon' => 'Building2', 'sort_order' => 1, 'permission' => 'codebook-departments.view'],
            ['type' => 'settings', 'parent_id' => $codebookParentId, 'title_key' => 'Delovna mesta', 'url' => '/codebook/job-titles', 'icon' => 'BriefcaseBusiness', 'sort_order' => 2, 'permission' => 'codebook-job-titles.view'],
            ['type' => 'settings', 'parent_id' => $codebookParentId, 'title_key' => 'Tipi opreme', 'url' => '/equipment/types', 'icon' => 'Wrench', 'sort_order' => 3, 'permission' => 'equipment-types.view'],
        ];

        foreach ($items as $item) {
            if (! DB::table('navigation_items')->where('url', $item['url'])->exists()) {
                DB::table('navigation_items')->insert([
                    'parent_id' => $item['parent_id'] ?? null,
                    'type' => $item['type'],
                    'title_key' => $item['title_key'],
                    'url' => $item['url'],
                    'icon' => $item['icon'],
                    'sort_order' => $item['sort_order'],
                    'is_active' => true,
                    'permission' => $item['permission'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        DB::table('navigation_items')
            ->where('url', '/dashbord')
            ->update(['url' => '/dashboard', 'updated_at' => $now]);

        $superadminId = DB::table('roles')->where('slug', 'superadmin')->value('id');
        if ($superadminId) {
            $assigned = DB::table('permission_role')->where('role_id', $superadminId)->pluck('permission_id');
            $missing = DB::table('permissions')->whereNotIn('id', $assigned)->pluck('id');

            foreach ($missing as $permissionId) {
                DB::table('permission_role')->insert([
                    'permission_id' => $permissionId,
                    'role_id' => $superadminId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }
    }

    public function down(): void
    {
        DB::table('navigation_items')->whereIn('url', [
            '/employee-list', '/articles', '/job-planning/projects', '/job-planning/tasks',
            '/equipment/vehicles', '/audit-log', '/codebook/departments', '/codebook/job-titles', '/equipment/types',
        ])->delete();

        DB::table('navigation_items')
            ->where('type', 'settings')
            ->whereNull('url')
            ->where('title_key', $this->codebookTitle)
            ->delete();

        $moduleNames = array_keys($this->modules);
        $permissionIds = DB::table('permissions')->whereIn('module', $moduleNames)->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $permissionIds)->delete();
        DB::table('permissions')->whereIn('module', $moduleNames)->delete();
        DB::table('modules')->whereIn('name', $moduleNames)->delete();

        DB::table('navigation_configs')->whereIn('type', array_keys($this->configs))->delete();
    }
};
