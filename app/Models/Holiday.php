<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use OwenIt\Auditing\Auditable;

class Holiday extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, Auditable;

    protected $fillable = [
        'country_code',
        'date',
        'title',
        'work_free_day',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'work_free_day' => 'boolean',
        ];
    }

    public function scopeWorkFree($query)
    {
        return $query->where('work_free_day', true);
    }

    public function scopeCountry($query, string $countryCode)
    {
        return $query->where('country_code', strtoupper($countryCode));
    }

    /**
     * Ali je dani datum praznik (dela prost dan) za izbrano državo.
     */
    public static function isHoliday(string|Carbon $date, string $countryCode = 'SI'): bool
    {
        $date = $date instanceof Carbon ? $date : Carbon::parse($date);

        return static::query()
            ->country($countryCode)
            ->workFree()
            ->whereDate('date', $date->toDateString())
            ->exists();
    }
}
