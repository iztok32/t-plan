<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class EmployeeChild extends Model implements AuditableContract
{
    use Auditable, SoftDeletes;

    protected $table = 'employee_children';

    protected $fillable = ['employee_id', 'full_name', 'birth_date'];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
