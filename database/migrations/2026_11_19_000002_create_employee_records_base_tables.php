<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Kadrovska evidenca – 1. faza: šifrant držav, naslovi, pogodbe in razširjeni
 * osebni podatki. Obstoječi naslov in podatki o zaposlitvi iz tabele employees
 * se prenesejo v nove tabele, stari stolpci pa se odstranijo.
 */
return new class extends Migration
{
    /** Stari employment_type => tip pogodbe. */
    private array $typeMap = [
        'full_time' => 'indefinite',
        'part_time' => 'indefinite',
        'contract' => 'service',
        'temporary' => 'fixed_term',
        'other' => 'indefinite',
    ];

    public function up(): void
    {
        Schema::create('countries', function (Blueprint $table) {
            $table->id();
            $table->string('code', 2)->unique();
            $table->string('name', 100);
            $table->unsignedSmallInteger('sort_order')->default(100);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        $now = now();
        $countries = [
            ['SI', 'Slovenija', 1], ['HR', 'Hrvaška', 2], ['BA', 'Bosna in Hercegovina', 3], ['RS', 'Srbija', 4],
            ['MK', 'Severna Makedonija', 5], ['ME', 'Črna gora', 6], ['XK', 'Kosovo', 7], ['AT', 'Avstrija', 8],
            ['IT', 'Italija', 9], ['HU', 'Madžarska', 10], ['DE', 'Nemčija', 11],
            ['AL', 'Albanija', 100], ['BE', 'Belgija', 100], ['BG', 'Bolgarija', 100], ['CZ', 'Češka', 100],
            ['DK', 'Danska', 100], ['EE', 'Estonija', 100], ['FI', 'Finska', 100], ['FR', 'Francija', 100],
            ['GR', 'Grčija', 100], ['IE', 'Irska', 100], ['LV', 'Latvija', 100], ['LT', 'Litva', 100],
            ['LU', 'Luksemburg', 100], ['MD', 'Moldavija', 100], ['NL', 'Nizozemska', 100], ['NO', 'Norveška', 100],
            ['PL', 'Poljska', 100], ['PT', 'Portugalska', 100], ['RO', 'Romunija', 100], ['SK', 'Slovaška', 100],
            ['ES', 'Španija', 100], ['SE', 'Švedska', 100], ['CH', 'Švica', 100], ['TR', 'Turčija', 100],
            ['UA', 'Ukrajina', 100], ['GB', 'Združeno kraljestvo', 100], ['US', 'Združene države Amerike', 100],
            ['IN', 'Indija', 100], ['NP', 'Nepal', 100], ['PH', 'Filipini', 100],
        ];
        DB::table('countries')->insert(array_map(fn ($c) => [
            'code' => $c[0], 'name' => $c[1], 'sort_order' => $c[2], 'is_active' => true,
            'created_at' => $now, 'updated_at' => $now,
        ], $countries));

        Schema::table('employees', function (Blueprint $table) {
            $table->foreignId('citizenship_country_id')->nullable()->constrained('countries')->nullOnDelete();
            $table->string('iban', 34)->nullable();
            $table->string('bank_name', 100)->nullable();
            $table->string('work_phone', 30)->nullable();
        });

        Schema::create('employee_addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20); // permanent | temporary
            $table->string('address')->nullable();
            $table->string('postal_code', 10)->nullable();
            $table->string('city', 100)->nullable();
            $table->foreignId('country_id')->nullable()->constrained('countries')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['employee_id', 'type']);
        });

        Schema::create('employee_contracts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('type', 30);
            $table->string('contract_number', 50)->nullable();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->date('probation_end_date')->nullable();
            $table->unsignedSmallInteger('notice_period_days')->nullable();
            $table->decimal('daily_hours', 4, 2)->nullable();
            $table->decimal('weekly_hours', 5, 2)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['employee_id', 'start_date']);
        });

        // Prenos obstoječih podatkov
        $countryIds = DB::table('countries')->pluck('id', 'name');
        DB::table('employees')->orderBy('id')->each(function ($e) use ($now, $countryIds) {
            if ($e->address || $e->city || $e->postal_code) {
                DB::table('employee_addresses')->insert([
                    'employee_id' => $e->id,
                    'type' => 'permanent',
                    'address' => $e->address,
                    'postal_code' => $e->postal_code,
                    'city' => $e->city,
                    'country_id' => $countryIds[$e->country ?? ''] ?? null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            if ($e->employment_start_date) {
                $type = $this->typeMap[$e->employment_type] ?? 'indefinite';
                if ($type === 'indefinite' && $e->employment_end_date) {
                    $type = 'fixed_term';
                }
                DB::table('employee_contracts')->insert([
                    'employee_id' => $e->id,
                    'type' => $type,
                    'start_date' => $e->employment_start_date,
                    'end_date' => $e->employment_end_date,
                    'daily_hours' => $e->employment_type === 'part_time' ? 4 : 8,
                    'weekly_hours' => $e->employment_type === 'part_time' ? 20 : 40,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        });

        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['address', 'city', 'postal_code', 'country', 'employment_type', 'employment_start_date', 'employment_end_date']);
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->string('address')->nullable();
            $table->string('city')->nullable();
            $table->string('postal_code')->nullable();
            $table->string('country')->nullable()->default('Slovenija');
            $table->string('employment_type')->default('full_time');
            $table->date('employment_start_date')->nullable();
            $table->date('employment_end_date')->nullable();
        });

        $reverse = ['indefinite' => 'full_time', 'fixed_term' => 'temporary', 'service' => 'contract'];
        DB::table('employees')->orderBy('id')->each(function ($e) use ($reverse) {
            $address = DB::table('employee_addresses')
                ->leftJoin('countries', 'countries.id', '=', 'employee_addresses.country_id')
                ->where('employee_id', $e->id)->where('type', 'permanent')->whereNull('employee_addresses.deleted_at')
                ->first(['address', 'city', 'postal_code', 'countries.name as country']);
            $contract = DB::table('employee_contracts')
                ->where('employee_id', $e->id)->whereNull('deleted_at')
                ->orderByDesc('start_date')->first();

            DB::table('employees')->where('id', $e->id)->update([
                'address' => $address?->address,
                'city' => $address?->city,
                'postal_code' => $address?->postal_code,
                'country' => $address?->country ?? 'Slovenija',
                'employment_type' => match (true) {
                    ! $contract => 'full_time',
                    $contract->type === 'indefinite' && $contract->weekly_hours !== null && (float) $contract->weekly_hours < 40 => 'part_time',
                    default => $reverse[$contract->type] ?? 'other',
                },
                'employment_start_date' => $contract?->start_date,
                'employment_end_date' => $contract?->end_date,
            ]);
        });

        Schema::dropIfExists('employee_contracts');
        Schema::dropIfExists('employee_addresses');

        Schema::table('employees', function (Blueprint $table) {
            $table->dropConstrainedForeignId('citizenship_country_id');
            $table->dropColumn(['iban', 'bank_name', 'work_phone']);
        });

        Schema::dropIfExists('countries');
    }
};
