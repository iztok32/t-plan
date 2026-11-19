<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class EmployeeAddress extends Model implements AuditableContract
{
    use Auditable, SoftDeletes;

    public const PERMANENT = 'permanent';

    public const TEMPORARY = 'temporary';

    protected $fillable = ['employee_id', 'type', 'address', 'postal_code', 'city', 'country_id'];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }
}
