<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Auditable;

class AttendanceDayInterval extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, Auditable;

    protected $fillable = [
        'attendance_day_id',
        'attendance_interval_type_id',
        'parent_interval_id',
        'check_in',
        'check_out',
        'check_in_actual',
        'check_out_actual',
    ];

    protected function casts(): array
    {
        return [
            'check_in' => 'datetime',
            'check_out' => 'datetime',
            'check_in_actual' => 'datetime',
            'check_out_actual' => 'datetime',
        ];
    }

    public function attendanceDay()
    {
        return $this->belongsTo(AttendanceDay::class);
    }

    public function type()
    {
        return $this->belongsTo(AttendanceIntervalType::class, 'attendance_interval_type_id');
    }

    public function parentInterval()
    {
        return $this->belongsTo(AttendanceDayInterval::class, 'parent_interval_id');
    }

    public function childIntervals()
    {
        return $this->hasMany(AttendanceDayInterval::class, 'parent_interval_id');
    }

    public function scopeOpen($query)
    {
        return $query->whereNull('check_out');
    }
}
