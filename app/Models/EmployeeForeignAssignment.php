<?php

namespace App\Models;

use App\Models\Concerns\HasPrivateAttachment;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Spatie\MediaLibrary\HasMedia;

/** Napotitev na delo v tujino s potrdilom A1 (priloga). */
class EmployeeForeignAssignment extends Model implements AuditableContract, HasMedia
{
    use Auditable, HasPrivateAttachment, SoftDeletes;

    protected $fillable = ['employee_id', 'country_id', 'from_date', 'to_date', 'a1_number', 'notes'];

    protected function casts(): array
    {
        return [
            'from_date' => 'date',
            'to_date' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }
}
