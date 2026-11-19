<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Dovoljenja za HR dokumente (občutljivo) in šifrant vrst dokumentov ter
 * menijska postavka pod "Šifranti". Dovoljenja dobi vloga superadmin.
 */
return new class extends Migration
{
    /** @var array<string, array{web_root: string, description: string, actions: list<string>}> */
    private array $modules = [
        'employee-documents' => [
            'web_root' => 'employee-list/employee-documents',
            'description' => 'Kadrovska evidenca – HR dokumenti',
            'actions' => ['view', 'edit'],
        ],
        'codebook-document-types' => [
            'web_root' => 'codebook/document-types',
            'description' => 'Šifrant vrst dokumentov',
            'actions' => ['view', 'create', 'edit', 'delete'],
        ],
    ];

    private string $navUrl = '/codebook/document-types';

    public function up(): void
    {
        $now = now();
        $superadminId = DB::table('roles')->where('slug', 'superadmin')->value('id');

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

            foreach ($module['actions'] as $action) {
                $slug = "{$name}.{$action}";
                $permissionId = DB::table('permissions')->where('slug', $slug)->value('id')
                    ?? DB::table('permissions')->insertGetId([
                        'name' => ucfirst($action).' '.$name,
                        'slug' => $slug,
                        'module' => $name,
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);

                if ($superadminId && ! DB::table('permission_role')->where(['permission_id' => $permissionId, 'role_id' => $superadminId])->exists()) {
                    DB::table('permission_role')->insert([
                        'permission_id' => $permissionId,
                        'role_id' => $superadminId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }

        $codebookParentId = DB::table('navigation_items')
            ->where('type', 'settings')->whereNull('url')->where('title_key', 'Šifranti')
            ->value('id');

        if (! DB::table('navigation_items')->where('url', $this->navUrl)->exists()) {
            DB::table('navigation_items')->insert([
                'parent_id' => $codebookParentId,
                'type' => 'settings',
                'title_key' => 'Vrste dokumentov',
                'url' => $this->navUrl,
                'icon' => 'FileText',
                'sort_order' => 4,
                'is_active' => true,
                'permission' => 'codebook-document-types.view',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        DB::table('navigation_items')->where('url', $this->navUrl)->delete();

        $names = array_keys($this->modules);
        $permissionIds = DB::table('permissions')->whereIn('module', $names)->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $permissionIds)->delete();
        DB::table('permissions')->whereIn('module', $names)->delete();
        DB::table('modules')->whereIn('name', $names)->delete();
    }
};
