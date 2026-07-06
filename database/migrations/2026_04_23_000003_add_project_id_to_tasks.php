<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->foreignId('project_id')->nullable()->after('parent_id')
                ->constrained('projects')->nullOnDelete();
        });

        // Assign all existing tasks to the system project
        $systemProjectId = DB::table('projects')->where('is_system', true)->value('id');
        if ($systemProjectId) {
            DB::table('tasks')->whereNull('deleted_at')->update(['project_id' => $systemProjectId]);
        }
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropForeign(['project_id']);
            $table->dropColumn('project_id');
        });
    }
};
