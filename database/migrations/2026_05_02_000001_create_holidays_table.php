<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('holidays', function (Blueprint $table) {
            $table->id();
            $table->string('country_code', 2)->default('SI');
            $table->date('date');
            $table->string('title', 150);
            $table->boolean('work_free_day')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['country_code', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('holidays');
    }
};
