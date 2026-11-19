<?php

namespace App\Models;

use App\Enums\EducationLevel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class EmployeeEducation extends Model implements AuditableContract
{
    use Auditable, SoftDeletes;

    protected $table = 'employee_education';

    protected $fillable = ['employee_id', 'degree_level', 'institution', 'field_of_study'];

    protected function casts(): array
    {
        return [
            'degree_level' => EducationLevel::class,
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
