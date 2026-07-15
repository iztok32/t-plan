<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Auditable;

class Employee extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, Auditable;

    protected $fillable = [
        'user_id',
        'employee_number',
        'first_name',
        'last_name',
        'gender',
        'date_of_birth',
        'place_of_birth',
        'emso',
        'tax_number',
        'email',
        'phone',
        'address',
        'city',
        'postal_code',
        'country',
        'department_id',
        'job_title_id',
        'employment_type',
        'employment_start_date',
        'employment_end_date',
        'notes',
        'is_active',
    ];

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function jobTitle()
    {
        return $this->belongsTo(JobTitle::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function attendanceDays()
    {
        return $this->hasMany(AttendanceDay::class);
    }

    public function attendanceMonths()
    {
        return $this->hasMany(AttendanceMonth::class);
    }

    public function assignments()
    {
        return $this->hasMany(AssignmentData::class);
    }

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'employment_start_date' => 'date',
            'employment_end_date' => 'date',
            'is_active' => 'boolean',
        ];
    }

    public function getFullNameAttribute(): string
    {
        return "{$this->first_name} {$this->last_name}";
    }

    public static function generateEmployeeNumber(): string
    {
        $last = self::withTrashed()->orderByDesc('id')->first();
        $next = $last ? ((int) ltrim($last->employee_number, 'E') + 1) : 1;
        return 'E' . str_pad($next, 5, '0', STR_PAD_LEFT);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeInactive($query)
    {
        return $query->where('is_active', false);
    }
}
