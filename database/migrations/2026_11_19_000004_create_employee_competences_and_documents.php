<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Kadrovska evidenca – 2. faza: izobrazba, kvalifikacije (licence, certifikati,
 * usposabljanja) in HR dokumenti s šifrantom vrst dokumentov.
 * Datoteke hrani spatie/medialibrary na zasebnem disku.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('document_types', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('description', 500)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        $now = now();
        DB::table('document_types')->insert(array_map(fn (array $t) => [
            'name' => $t[0], 'description' => $t[1], 'is_active' => true, 'created_at' => $now, 'updated_at' => $now,
        ], [
            ['Pogodba o zaposlitvi', 'Podpisana pogodba in aneksi'],
            ['Zdravniško spričevalo', 'Predhodni in obdobni zdravstveni pregled'],
            ['Varnost in zdravje pri delu', 'Potrdilo o usposabljanju za varno delo'],
            ['Izjava o varstvu osebnih podatkov', null],
            ['Delovno dovoljenje', 'Enotno dovoljenje za prebivanje in delo'],
            ['Drugo', null],
        ]));

        Schema::create('employee_education', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('degree_level', 10);
            $table->string('institution')->nullable();
            $table->string('field_of_study')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('employee_qualifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('issuer')->nullable();
            $table->date('issued_at')->nullable();
            $table->date('expires_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['employee_id', 'expires_at']);
        });

        Schema::create('employee_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->foreignId('document_type_id')->constrained('document_types')->restrictOnDelete();
            $table->string('title');
            $table->date('valid_from');
            $table->date('valid_to')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['employee_id', 'valid_to']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employee_documents');
        Schema::dropIfExists('employee_qualifications');
        Schema::dropIfExists('employee_education');
        Schema::dropIfExists('document_types');
    }
};
