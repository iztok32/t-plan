<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Slovenska davčna številka: 8 števk, prva ni 0, kontrolna števka (mod 11).
 */
class TaxNumber implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! self::isValid((string) $value)) {
            $fail(__('The tax number is not valid.'));
        }
    }

    public static function isValid(string $value): bool
    {
        if (! preg_match('/^[1-9]\d{7}$/', $value)) {
            return false;
        }

        $sum = 0;
        for ($i = 0; $i < 7; $i++) {
            $sum += (int) $value[$i] * (8 - $i);
        }
        $check = 11 - ($sum % 11);
        if ($check === 11) {
            return false;
        }

        return ($check === 10 ? 0 : $check) === (int) $value[7];
    }
}
