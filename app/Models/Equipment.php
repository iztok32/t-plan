<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Auditable;

class Equipment extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, Auditable;

    protected $table = 'equipment';

    protected $fillable = [
        'equipment_category_id',
        'equipment_type_id',
        'name',
        'registration_number',
        'serial_number',
        'manufacturer',
        'model',
        'year_of_manufacture',
        'first_registration_date',
        'purchase_date',
        'purchase_price',
        'status',
        'notes',
        'is_active',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'first_registration_date' => 'date',
            'purchase_date'           => 'date',
            'purchase_price'          => 'decimal:2',
            'is_active'               => 'boolean',
        ];
    }

    public function category()
    {
        return $this->belongsTo(EquipmentCategory::class, 'equipment_category_id');
    }

    public function type()
    {
        return $this->belongsTo(EquipmentType::class, 'equipment_type_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function assignments()
    {
        return $this->hasMany(AssignmentData::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
