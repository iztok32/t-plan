<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_day_intervals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('attendance_day_id')->constrained('attendance_day')->restrictOnDelete();
            $table->dateTime('check_in');
            $table->dateTime('check_out')->nullable();
            $table->dateTime('check_in_actual');
            $table->dateTime('check_out_actual')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_day_intervals');
    }
};
