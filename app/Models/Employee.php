<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Redactors\LeftRedactor;

class Employee extends Model implements AuditableContract
{
    use Auditable, HasFactory, SoftDeletes;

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
        'citizenship_country_id',
        'iban',
        'bank_name',
        'email',
        'phone',
        'work_phone',
        'department_id',
        'job_title_id',
        'notes',
        'is_active',
    ];

    /**
     * Občutljivi podatki so v revizijskem dnevniku delno zakriti,
     * ker ima do dnevnika dostop širši krog uporabnikov.
     */
    protected $attributeModifiers = [
        'emso' => LeftRedactor::class,
        'tax_number' => LeftRedactor::class,
        'iban' => LeftRedactor::class,
    ];

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function jobTitle(): BelongsTo
    {
        return $this->belongsTo(JobTitle::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function citizenship(): BelongsTo
    {
        return $this->belongsTo(Country::class, 'citizenship_country_id');
    }

    public function addresses(): HasMany
    {
        return $this->hasMany(EmployeeAddress::class);
    }

    public function permanentAddress(): HasOne
    {
        return $this->hasOne(EmployeeAddress::class)->where('type', EmployeeAddress::PERMANENT);
    }

    public function temporaryAddress(): HasOne
    {
        return $this->hasOne(EmployeeAddress::class)->where('type', EmployeeAddress::TEMPORARY);
    }

    public function contracts(): HasMany
    {
        return $this->hasMany(EmployeeContract::class)->orderByDesc('start_date');
    }

    public function currentContract(): HasOne
    {
        return $this->hasOne(EmployeeContract::class)->ofMany(
            ['start_date' => 'max', 'id' => 'max'],
            fn ($query) => $query->validOn(),
        );
    }

    public function education(): HasMany
    {
        return $this->hasMany(EmployeeEducation::class)->orderBy('id');
    }

    public function qualifications(): HasMany
    {
        return $this->hasMany(EmployeeQualification::class)->orderByRaw('expires_at is null')->orderBy('expires_at');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(EmployeeDocument::class)->orderByDesc('valid_from');
    }

    public function emergencyContacts(): HasMany
    {
        return $this->hasMany(EmployeeEmergencyContact::class)->orderByDesc('is_primary')->orderBy('id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(EmployeeChild::class)->orderBy('birth_date');
    }

    public function workPermits(): HasMany
    {
        return $this->hasMany(EmployeeWorkPermit::class)->orderByRaw('valid_to is null')->orderByDesc('valid_to');
    }

    public function foreignAssignments(): HasMany
    {
        return $this->hasMany(EmployeeForeignAssignment::class)->orderByDesc('from_date');
    }

    public function attendanceDays(): HasMany
    {
        return $this->hasMany(AttendanceDay::class);
    }

    public function attendanceMonths(): HasMany
    {
        return $this->hasMany(AttendanceMonth::class);
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(AssignmentData::class);
    }

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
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

        return 'E'.str_pad($next, 5, '0', STR_PAD_LEFT);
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
