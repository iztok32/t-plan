<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\EmployeeWorkPermit;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

/**
 * Preveri, ali ima zaposleni izpolnjene obvezne sklope kartice. Kateri sklopi so
 * obvezni, določajo nastavitve hr.required_*. Upoštevajo se le sklopi, ki jih
 * uporabnik sme videti, in le aktivni zaposleni.
 */
class EmployeeCompletenessService
{
    /** Sklop kartice => dovoljenje za ogled. */
    public const SECTIONS = [
        'personal' => 'employee-personal.view',
        'contracts' => 'employee-contracts.view',
        'competences' => 'employee-list.view',
        'documents' => 'employee-documents.view',
        'family' => 'employee-family.view',
        'permits' => 'employee-permits.view',
    ];

    /** Države EU, EGP in Švica: državljani ne potrebujejo dovoljenja za delo. */
    private const FREE_MOVEMENT = [
        'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT',
        'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'CH',
    ];

    /** @return list<string> obvezni sklopi, ki jih uporabnik sme videti */
    public function checkedSections(User $user): array
    {
        return array_values(array_filter(
            array_keys(self::SECTIONS),
            fn (string $section) => (bool) setting("hr.required_{$section}", false)
                && $user->hasPermission(self::SECTIONS[$section]),
        ));
    }

    /** Naloži relacije, potrebne za preverjanje. */
    public function load(Collection $employees, array $sections): void
    {
        $relations = array_filter([
            'personal' => in_array('personal', $sections, true) ? 'permanentAddress' : null,
            'contracts' => in_array('contracts', $sections, true) ? 'currentContract' : null,
            'competences' => in_array('competences', $sections, true) ? 'education' : null,
            'documents' => in_array('documents', $sections, true) ? 'documents' : null,
            'family' => in_array('family', $sections, true) ? 'emergencyContacts' : null,
        ]);
        if (in_array('permits', $sections, true)) {
            $relations[] = 'citizenship';
            $relations[] = 'workPermits';
        }

        $employees->loadMissing(array_values($relations));
    }

    /**
     * @param  list<string>  $sections
     * @return list<string> sklopi, ki niso izpolnjeni
     */
    public function missing(Employee $e, array $sections): array
    {
        if (! $e->is_active) {
            return [];
        }

        return array_values(array_filter($sections, fn (string $section) => ! match ($section) {
            'personal' => filled($e->emso) && filled($e->tax_number) && filled($e->permanentAddress?->address),
            'contracts' => $e->currentContract !== null,
            'competences' => $e->education->isNotEmpty(),
            'documents' => $e->documents->isNotEmpty(),
            'family' => $e->emergencyContacts->isNotEmpty(),
            'permits' => ! $this->needsWorkPermit($e) || $e->workPermits->contains(
                fn (EmployeeWorkPermit $p) => $p->valid_to === null || $p->valid_to->gte(today()),
            ),
        }));
    }

    private function needsWorkPermit(Employee $e): bool
    {
        $code = $e->citizenship?->code;

        return $code !== null && ! in_array($code, self::FREE_MOVEMENT, true);
    }
}
