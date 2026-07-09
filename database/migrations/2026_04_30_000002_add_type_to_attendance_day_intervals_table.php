<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_day_intervals', function (Blueprint $table) {
            $table->foreignId('attendance_interval_type_id')->nullable()->after('attendance_day_id')
                ->constrained('attendance_interval_types')->restrictOnDelete();
            $table->foreignId('parent_interval_id')->nullable()->after('attendance_interval_type_id')
                ->constrained('attendance_day_intervals')->restrictOnDelete();
        });

        // Obstoječi zapisi (pred uvedbo tipov) so nastali kot glavni delovni interval.
        $primaryTypeId = DB::table('attendance_interval_types')->where('is_primary', true)->orderBy('id')->value('id');
        if ($primaryTypeId) {
            DB::table('attendance_day_intervals')
                ->whereNull('attendance_interval_type_id')
                ->update(['attendance_interval_type_id' => $primaryTypeId]);
        }
    }

    public function down(): void
    {
        Schema::table('attendance_day_intervals', function (Blueprint $table) {
            $table->dropForeign(['attendance_interval_type_id']);
            $table->dropForeign(['parent_interval_id']);
            $table->dropColumn(['attendance_interval_type_id', 'parent_interval_id']);
        });
    }
};
