<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Kadrovska evidenca – 3. faza: nujni kontakti, otroci, dovoljenja za delo
 * in napotitve v tujino (A1). Vključuje ločena dovoljenja za oba sklopa.
 */
return new class extends Migration
{
    /** @var array<string, string> */
    private array $modules = [
        'employee-family' => 'Kadrovska evidenca – družina in nujni kontakti',
        'employee-permits' => 'Kadrovska evidenca – dovoljenja za delo in napotitve A1',
    ];

    public function up(): void
    {
        Schema::create('employee_emergency_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('full_name', 150);
            $table->string('relation', 100)->nullable();
            $table->string('phone', 30);
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('employee_children', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('full_name', 150);
            $table->date('birth_date');
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('employee_work_permits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('type', 30);
            $table->string('number', 50)->nullable();
            $table->date('issued_at')->nullable();
            $table->date('valid_to')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['employee_id', 'valid_to']);
        });

        Schema::create('employee_foreign_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->foreignId('country_id')->constrained('countries')->restrictOnDelete();
            $table->date('from_date');
            $table->date('to_date');
            $table->string('a1_number', 50)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['employee_id', 'to_date']);
        });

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
    }

    public function down(): void
    {
        $names = array_keys($this->modules);
        $permissionIds = DB::table('permissions')->whereIn('module', $names)->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $permissionIds)->delete();
        DB::table('permissions')->whereIn('module', $names)->delete();
        DB::table('modules')->whereIn('name', $names)->delete();

        Schema::dropIfExists('employee_foreign_assignments');
        Schema::dropIfExists('employee_work_permits');
        Schema::dropIfExists('employee_children');
        Schema::dropIfExists('employee_emergency_contacts');
    }
};
