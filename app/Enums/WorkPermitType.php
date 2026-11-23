<?php

namespace App\Enums;

/**
 * Vrsta dovoljenja za prebivanje oz. delo tujca. Labele so ključi za prevode.
 */
enum WorkPermitType: string
{
    case SinglePermit = 'single_permit';
    case WorkPermit = 'work_permit';
    case EuRegistration = 'eu_registration';
    case BlueCard = 'blue_card';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::SinglePermit => 'Single residence and work permit',
            self::WorkPermit => 'Work permit',
            self::EuRegistration => 'EU residence registration certificate',
            self::BlueCard => 'EU Blue Card',
            self::Other => 'Other permit',
        };
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $t) => ['value' => $t->value, 'label' => $t->label()], self::cases());
    }
}
