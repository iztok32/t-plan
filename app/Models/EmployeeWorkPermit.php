<?php

namespace App\Models;

use App\Enums\WorkPermitType;
use App\Models\Concerns\HasPrivateAttachment;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Spatie\MediaLibrary\HasMedia;

class EmployeeWorkPermit extends Model implements AuditableContract, HasMedia
{
    use Auditable, HasPrivateAttachment, SoftDeletes;

    protected $fillable = ['employee_id', 'type', 'number', 'issued_at', 'valid_to', 'notes'];

    protected function casts(): array
    {
        return [
            'type' => WorkPermitType::class,
            'issued_at' => 'date',
            'valid_to' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
