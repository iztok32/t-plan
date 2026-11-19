<?php

namespace App\Models;

use App\Enums\ContractType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class EmployeeContract extends Model implements AuditableContract
{
    use Auditable, SoftDeletes;

    protected $fillable = [
        'employee_id',
        'type',
        'contract_number',
        'start_date',
        'end_date',
        'probation_end_date',
        'notice_period_days',
        'daily_hours',
        'weekly_hours',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'type' => ContractType::class,
            'start_date' => 'date',
            'end_date' => 'date',
            'probation_end_date' => 'date',
            'notice_period_days' => 'integer',
            'daily_hours' => 'decimal:2',
            'weekly_hours' => 'decimal:2',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    /** Pogodbe, ki veljajo na izbrani dan (privzeto danes). */
    public function scopeValidOn(Builder $query, ?string $date = null): Builder
    {
        $date ??= now()->toDateString();

        return $query->whereDate('start_date', '<=', $date)
            ->where(fn (Builder $q) => $q->whereNull('end_date')->orWhereDate('end_date', '>=', $date));
    }
}
