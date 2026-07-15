<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Auditable;

class AssignmentData extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, Auditable;

    protected $table = 'assignment_data';

    protected $fillable = [
        'task_id',
        'employee_id',
        'equipment_id',
        'planned_start',
        'planned_end',
        'notes',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'planned_start' => 'datetime',
            'planned_end' => 'datetime',
        ];
    }

    public function task()
    {
        return $this->belongsTo(Task::class);
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function equipment()
    {
        return $this->belongsTo(Equipment::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Zadolžitve iste naloge, ki se časovno prekrivajo z danim obdobjem za istega zaposlenega ali opremo.
     * Prekrivanje z drugo nalogo se namenoma ne šteje za konflikt.
     */
    public function scopeOverlapping($query, ?int $taskId, ?int $employeeId, ?int $equipmentId, $start, $end, ?int $ignoreId = null)
    {
        return $query
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->where('task_id', $taskId)
            ->where('planned_start', '<', $end)
            ->where('planned_end', '>', $start)
            ->where(function ($q) use ($employeeId, $equipmentId) {
                $q->when($employeeId, fn ($sq) => $sq->orWhere('employee_id', $employeeId))
                    ->when($equipmentId, fn ($sq) => $sq->orWhere('equipment_id', $equipmentId));
            });
    }
}
