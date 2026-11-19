<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Ločena dovoljenja za občutljive sklope kartice zaposlenega.
 * Dodeljena so vlogi superadmin; ostalim vlogam jih dodeli administrator.
 */
return new class extends Migration
{
    /** @var array<string, string> */
    private array $modules = [
        'employee-personal' => 'Kadrovska evidenca – osebni podatki (EMŠO, davčna, IBAN, naslovi)',
        'employee-contracts' => 'Kadrovska evidenca – pogodbe o zaposlitvi',
    ];

    public function up(): void
    {
        $now = now();
        $superadminId = DB::table('roles')->where('slug', 'superadmin')->value('id');

        foreach ($this->modules as $name => $description) {
            if (! DB::table('modules')->where('name', $name)->exists()) {
                DB::table('modules')->insert([
                    'name' => $name,
                    'web_root' => 'employee-list/'.$name,
                    'description' => $description,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            foreach (['view', 'edit'] as $action) {
                $slug = "{$name}.{$action}";
                $permissionId = DB::table('permissions')->where('slug', $slug)->value('id');
                if (! $permissionId) {
                    $permissionId = DB::table('permissions')->insertGetId([
                        'name' => ucfirst($action).' '.$name,
                        'slug' => $slug,
                        'module' => $name,
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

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
    }

    public function down(): void
    {
        $names = array_keys($this->modules);
        $permissionIds = DB::table('permissions')->whereIn('module', $names)->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $permissionIds)->delete();
        DB::table('permissions')->whereIn('module', $names)->delete();
        DB::table('modules')->whereIn('name', $names)->delete();
    }
};
