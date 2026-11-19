<?php

namespace Tests\Unit;

use App\Rules\Emso;
use App\Rules\TaxNumber;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class SlovenianIdentifierRulesTest extends TestCase
{
    public static function emsoProvider(): array
    {
        return [
            'veljaven, rojen 1971' => ['1405971500003', true],
            'veljaven, rojen 2001' => ['1206001500008', true],
            'napačna kontrolna števka' => ['1405971500002', false],
            'neveljaven datum (31. 2.)' => ['3102971500008', false],
            'prekratek' => ['140597150000', false],
            'črke' => ['14059715000AB', false],
        ];
    }

    #[DataProvider('emsoProvider')]
    public function test_emso(string $value, bool $expected): void
    {
        $this->assertSame($expected, Emso::isValid($value));
    }

    public static function taxProvider(): array
    {
        return [
            'veljavna' => ['10000011', true],
            'napačna kontrolna števka' => ['10000012', false],
            'začne se z 0' => ['01234567', false],
            'prekratka' => ['1000001', false],
        ];
    }

    #[DataProvider('taxProvider')]
    public function test_tax_number(string $value, bool $expected): void
    {
        $this->assertSame($expected, TaxNumber::isValid($value));
    }
}
