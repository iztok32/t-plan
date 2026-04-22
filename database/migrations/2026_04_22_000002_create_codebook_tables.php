<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150)->unique();
            $table->string('description', 500)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('job_titles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150)->unique();
            $table->string('description', 500)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['department', 'job_title']);
            $table->foreignId('department_id')->nullable()->after('country')->constrained('departments')->nullOnDelete();
            $table->foreignId('job_title_id')->nullable()->after('department_id')->constrained('job_titles')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropForeign(['department_id']);
            $table->dropForeign(['job_title_id']);
            $table->dropColumn(['department_id', 'job_title_id']);
            $table->string('department', 150)->nullable();
            $table->string('job_title', 150)->nullable();
        });

        Schema::dropIfExists('job_titles');
        Schema::dropIfExists('departments');
    }
};
