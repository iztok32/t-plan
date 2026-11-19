<?php

namespace App\Enums;

/**
 * Vrsta pogodbe. Labele so angleški ključi za prevode (lang/*.json).
 */
enum ContractType: string
{
    case Indefinite = 'indefinite';
    case FixedTerm = 'fixed_term';
    case Student = 'student';
    case Service = 'service';
    case Agency = 'agency';
    case Retiree = 'retiree';

    public function label(): string
    {
        return match ($this) {
            self::Indefinite => 'Indefinite term',
            self::FixedTerm => 'Fixed term',
            self::Student => 'Student work',
            self::Service => 'Service contract',
            self::Agency => 'Agency work',
            self::Retiree => 'Retiree work',
        };
    }

    public function requiresEndDate(): bool
    {
        return $this === self::FixedTerm;
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $t) => ['value' => $t->value, 'label' => $t->label()], self::cases());
    }
}
