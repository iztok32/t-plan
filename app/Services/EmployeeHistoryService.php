<?php

namespace App\Services;

use App\Models\Country;
use App\Models\Department;
use App\Models\DocumentType;
use App\Models\Employee;
use App\Models\EmployeeAddress;
use App\Models\EmployeeChild;
use App\Models\EmployeeContract;
use App\Models\EmployeeDocument;
use App\Models\EmployeeEducation;
use App\Models\EmployeeEmergencyContact;
use App\Models\EmployeeForeignAssignment;
use App\Models\EmployeeQualification;
use App\Models\EmployeeWorkPermit;
use App\Models\JobTitle;
use App\Models\User;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Collection;
use OwenIt\Auditing\Models\Audit;

/**
 * Zgodovina sprememb kartice zaposlenega iz revizijskega dnevnika.
 * Prikaže le sklope in polja, ki jih uporabnik sme videti.
 */
class EmployeeHistoryService
{
    private const LIMIT = 200;

    /** Model zapisa na kartici => [sklop, dovoljenje za ogled]. */
    private const CHILD_MODELS = [
        EmployeeAddress::class => ['personal', 'employee-personal.view'],
        EmployeeContract::class => ['contracts', 'employee-contracts.view'],
        EmployeeEducation::class => ['competences', 'employee-list.view'],
        EmployeeQualification::class => ['competences', 'employee-list.view'],
        EmployeeDocument::class => ['documents', 'employee-documents.view'],
        EmployeeEmergencyContact::class => ['family', 'employee-family.view'],
        EmployeeChild::class => ['family', 'employee-family.view'],
        EmployeeWorkPermit::class => ['permits', 'employee-permits.view'],
        EmployeeForeignAssignment::class => ['permits', 'employee-permits.view'],
    ];

    /** Polja zaposlenega, ki spadajo med osebne podatke. */
    private const PERSONAL_FIELDS = ['emso', 'tax_number', 'date_of_birth', 'place_of_birth', 'citizenship_country_id', 'iban', 'bank_name'];

    private const HIDDEN_FIELDS = ['id', 'employee_id', 'created_at', 'updated_at', 'deleted_at'];

    /** Tuji ključi, ki se prikažejo z imenom. */
    private const LOOKUPS = [
        'department_id' => Department::class,
        'job_title_id' => JobTitle::class,
        'citizenship_country_id' => Country::class,
        'country_id' => Country::class,
        'document_type_id' => DocumentType::class,
    ];

    /** @var array<string, array<int, string>> */
    private array $names = [];

    /** @return Collection<int, array<string, mixed>> */
    public function for(Employee $employee, User $user): Collection
    {
        $canPersonal = $user->hasPermission('employee-personal.view');
        $visibleChildren = array_filter(self::CHILD_MODELS, fn (array $def) => $user->hasPermission($def[1]));

        $audits = Audit::query()
            ->with('user')
            ->where(function ($q) use ($employee, $visibleChildren) {
                $q->where(fn ($q) => $q->where('auditable_type', Employee::class)->where('auditable_id', $employee->id));
                foreach (array_keys($visibleChildren) as $model) {
                    $ids = $model::withTrashed()->where('employee_id', $employee->id)->pluck('id');
                    if ($ids->isNotEmpty()) {
                        $q->orWhere(fn ($q) => $q->where('auditable_type', $model)->whereIn('auditable_id', $ids));
                    }
                }
            })
            ->latest('id')
            ->limit(self::LIMIT)
            ->get();

        return $audits->flatMap(function (Audit $audit) use ($canPersonal) {
            $changes = collect($audit->getModified())
                ->except(self::HIDDEN_FIELDS)
                ->reject(fn (array $c) => ($c['old'] ?? null) === ($c['new'] ?? null));

            if ($audit->auditable_type === Employee::class) {
                // Zapis zaposlenega razdelimo na osnovne in osebne podatke.
                return collect([
                    'basic' => $changes->except(self::PERSONAL_FIELDS),
                    'personal' => $canPersonal ? $changes->only(self::PERSONAL_FIELDS) : collect(),
                ])
                    ->filter(fn (Collection $c) => $c->isNotEmpty())
                    ->map(fn (Collection $c, string $section) => $this->entry($audit, $section, $c))
                    ->values();
            }

            return $changes->isEmpty() && $audit->event !== 'deleted'
                ? []
                : [$this->entry($audit, self::CHILD_MODELS[$audit->auditable_type][0], $changes)];
        })->values();
    }

    /** @param Collection<string, array{old?: mixed, new?: mixed}> $changes */
    private function entry(Audit $audit, string $section, Collection $changes): array
    {
        return [
            'id' => $audit->id.'-'.$section,
            'date' => $audit->created_at->toIso8601String(),
            'user' => $audit->user?->name,
            'event' => $audit->event,
            'section' => $section,
            'record' => class_basename($audit->auditable_type),
            'changes' => $changes->map(fn (array $c, string $field) => [
                'field' => $field,
                'old' => $this->display($field, $c['old'] ?? null),
                'new' => $this->display($field, $c['new'] ?? null),
            ])->values()->all(),
        ];
    }

    private function display(string $field, mixed $value): mixed
    {
        if ($value === null || ! isset(self::LOOKUPS[$field])) {
            return $value;
        }

        $model = self::LOOKUPS[$field];
        $query = in_array(SoftDeletes::class, class_uses_recursive($model), true) ? $model::withTrashed() : $model::query();
        $this->names[$model] ??= $query->pluck('name', 'id')->all();

        return $this->names[$model][$value] ?? $value;
    }
}
