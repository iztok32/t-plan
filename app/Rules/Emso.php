<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Enotna matična številka občana: 13 števk, veljaven datum rojstva in kontrolna števka (mod 11).
 */
class Emso implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! self::isValid((string) $value)) {
            $fail(__('The EMŠO is not valid.'));
        }
    }

    public static function isValid(string $value): bool
    {
        if (! preg_match('/^\d{13}$/', $value)) {
            return false;
        }

        $day = (int) substr($value, 0, 2);
        $month = (int) substr($value, 2, 2);
        $yearPart = (int) substr($value, 4, 3);
        $year = $yearPart >= 800 ? 1000 + $yearPart : 2000 + $yearPart;
        if (! checkdate($month, $day, $year)) {
            return false;
        }

        $weights = [7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
        $sum = 0;
        foreach ($weights as $i => $weight) {
            $sum += (int) $value[$i] * $weight;
        }
        $check = 11 - ($sum % 11);
        if ($check === 10) {
            return false;
        }

        return ($check === 11 ? 0 : $check) === (int) $value[12];
    }
}
