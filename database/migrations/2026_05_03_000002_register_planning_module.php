<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private string $moduleName = 'planning';

    public function up(): void
    {
        $now = now();

        $moduleId = DB::table('modules')->where('name', $this->moduleName)->value('id');
        if (! $moduleId) {
            $moduleId = DB::table('modules')->insertGetId([
                'name' => $this->moduleName,
                'web_root' => 'planning',
                'description' => 'Razpored dela — planiranje zaposlenih in opreme na naloge',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $roleIds = DB::table('roles')->whereIn('slug', ['superadmin', 'admin'])->pluck('id');

        foreach (['view', 'create', 'edit', 'delete'] as $action) {
            $slug = "{$this->moduleName}.{$action}";
            $permissionId = DB::table('permissions')->where('slug', $slug)->value('id');
            if (! $permissionId) {
                $permissionId = DB::table('permissions')->insertGetId([
                    'name' => ucfirst($action) . ' ' . $this->moduleName,
                    'slug' => $slug,
                    'module' => $this->moduleName,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            foreach ($roleIds as $roleId) {
                $exists = DB::table('permission_role')
                    ->where('permission_id', $permissionId)
                    ->where('role_id', $roleId)
                    ->exists();

                if (! $exists) {
                    DB::table('permission_role')->insert([
                        'permission_id' => $permissionId,
                        'role_id' => $roleId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }

        $navExists = DB::table('navigation_items')->where('url', '/planning')->exists();
        if (! $navExists) {
            DB::table('navigation_items')->insert([
                'parent_id' => null,
                'type' => 'main_planiranje_1776020639',
                'title_key' => 'Razpored dela',
                'url' => '/planning',
                'sort_order' => 2,
                'is_active' => true,
                'permission' => 'planning.view',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        DB::table('navigation_items')->where('url', '/planning')->delete();

        $permissionIds = DB::table('permissions')->where('module', $this->moduleName)->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $permissionIds)->delete();
        DB::table('permissions')->where('module', $this->moduleName)->delete();
        DB::table('modules')->where('name', $this->moduleName)->delete();
    }
};
