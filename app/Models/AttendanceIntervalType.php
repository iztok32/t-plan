<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Auditable;

class AttendanceIntervalType extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, Auditable;

    protected $fillable = [
        'name',
        'depends_on_id',
        'is_primary',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_primary' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function dependsOn()
    {
        return $this->belongsTo(AttendanceIntervalType::class, 'depends_on_id');
    }

    public function dependents()
    {
        return $this->hasMany(AttendanceIntervalType::class, 'depends_on_id');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopePrimary($query)
    {
        return $query->where('is_primary', true);
    }

    /**
     * Ali sme zaposleni odpreti interval tega tipa glede na trenutno odprte tipe intervalov.
     * Odvisen tip zahteva, da je med odprtimi tipi tudi tip, od katerega je odvisen.
     */
    public function isClockInAllowed(iterable $openTypeIds): bool
    {
        if (! $this->depends_on_id) {
            return true;
        }

        return in_array($this->depends_on_id, is_array($openTypeIds) ? $openTypeIds : iterator_to_array($openTypeIds));
    }
}
