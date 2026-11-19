<?php

namespace App\Enums;

/**
 * Raven izobrazbe po slovenski klasifikaciji (KLASIUS). Labele so ključi za prevode.
 */
enum EducationLevel: string
{
    case I = 'I';
    case II = 'II';
    case III = 'III';
    case IV = 'IV';
    case V = 'V';
    case VI1 = 'VI/1';
    case VI2 = 'VI/2';
    case VII = 'VII';
    case VIII1 = 'VIII/1';
    case VIII2 = 'VIII/2';

    public function label(): string
    {
        return match ($this) {
            self::I => 'I – Incomplete primary education',
            self::II => 'II – Primary education',
            self::III => 'III – Lower vocational education',
            self::IV => 'IV – Secondary vocational education',
            self::V => 'V – Secondary technical or general education',
            self::VI1 => 'VI/1 – Higher vocational education',
            self::VI2 => 'VI/2 – Professional higher education (1st Bologna cycle)',
            self::VII => 'VII – University education (2nd Bologna cycle)',
            self::VIII1 => 'VIII/1 – Master of science',
            self::VIII2 => 'VIII/2 – Doctorate',
        };
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $l) => ['value' => $l->value, 'label' => $l->label()], self::cases());
    }
}
