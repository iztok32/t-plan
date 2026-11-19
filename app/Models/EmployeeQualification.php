<?php

namespace App\Models;

use App\Models\Concerns\HasPrivateAttachment;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Spatie\MediaLibrary\HasMedia;

/** Licenca, certifikat ali opravljeno usposabljanje. */
class EmployeeQualification extends Model implements AuditableContract, HasMedia
{
    use Auditable, HasPrivateAttachment, SoftDeletes;

    protected $fillable = ['employee_id', 'title', 'issuer', 'issued_at', 'expires_at', 'notes'];

    protected function casts(): array
    {
        return [
            'issued_at' => 'date',
            'expires_at' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
