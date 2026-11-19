<?php

namespace App\Models;

use App\Models\Concerns\HasPrivateAttachment;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Spatie\MediaLibrary\HasMedia;

class EmployeeDocument extends Model implements AuditableContract, HasMedia
{
    use Auditable, HasPrivateAttachment, SoftDeletes;

    protected $fillable = ['employee_id', 'document_type_id', 'title', 'valid_from', 'valid_to', 'notes'];

    protected function casts(): array
    {
        return [
            'valid_from' => 'date',
            'valid_to' => 'date',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function documentType(): BelongsTo
    {
        return $this->belongsTo(DocumentType::class);
    }
}
