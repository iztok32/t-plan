<?php

namespace App\Http\Controllers\Employee;

use App\Enums\ContractType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Employee\SaveEmployeeCardRequest;
use App\Models\Country;
use App\Models\Department;
use App\Models\Employee;
use App\Models\EmployeeAddress;
use App\Models\EmployeeContract;
use App\Models\JobTitle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kartica zaposlenega. Sklopi z občutljivimi podatki se odjemalcu pošljejo
 * samo, če ima uporabnik ustrezno dovoljenje za ogled.
 */
class EmployeeCardController extends Controller
{
    public function show(Request $request, Employee $employee): Response
    {
        $user = $request->user();
        $can = fn (string $permission) => $user->hasPermission($permission);

        $permissions = [
            'basic' => ['view' => true, 'edit' => $can('employee-list.edit')],
            'personal' => ['view' => $can('employee-personal.view'), 'edit' => $can('employee-personal.view') && $can('employee-personal.edit')],
            'contracts' => ['view' => $can('employee-contracts.view'), 'edit' => $can('employee-contracts.view') && $can('employee-contracts.edit')],
        ];

        $employee->load(['department:id,name', 'jobTitle:id,name']);

        $sections = ['basic' => $this->basicData($employee)];
        if ($permissions['personal']['view']) {
            $sections['personal'] = $this->personalData($employee);
        }
        if ($permissions['contracts']['view']) {
            $sections['contracts'] = $this->contractsData($employee);
        }

        return Inertia::render('Employee/EmployeeCard/Show', [
            'employee' => [
                'id' => $employee->id,
                'full_name' => $employee->full_name,
                'employee_number' => $employee->employee_number,
                'is_active' => $employee->is_active,
                'department_name' => $employee->department?->name,
                'job_title_name' => $employee->jobTitle?->name,
            ],
            'sections' => $sections,
            'permissions' => $permissions,
            'options' => [
                'departments' => Department::active()->orderBy('name')->get(['id', 'name']),
                'jobTitles' => JobTitle::active()->orderBy('name')->get(['id', 'name']),
                'countries' => $permissions['personal']['view'] ? Country::active()->ordered()->get(['id', 'code', 'name']) : [],
                'contractTypes' => ContractType::options(),
            ],
        ]);
    }

    public function update(SaveEmployeeCardRequest $request, Employee $employee): RedirectResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $employee) {
            if (isset($validated['basic'])) {
                $employee->update($validated['basic']);
            }
            if (isset($validated['personal'])) {
                $this->savePersonal($employee, $validated['personal']);
            }
            if (array_key_exists('contracts', $validated)) {
                $this->saveContracts($employee, $validated['contracts']);
            }
        });

        return redirect()->back()->with('success', __('Employee card saved.'));
    }

    private function savePersonal(Employee $employee, array $data): void
    {
        $employee->update([
            'emso' => $data['emso'] ?? null,
            'tax_number' => $data['tax_number'] ?? null,
            'date_of_birth' => $data['date_of_birth'] ?? null,
            'place_of_birth' => $data['place_of_birth'] ?? null,
            'citizenship_country_id' => $data['citizenship_country_id'] ?? null,
            'iban' => isset($data['iban']) ? strtoupper(str_replace(' ', '', $data['iban'])) : null,
            'bank_name' => $data['bank_name'] ?? null,
        ]);

        $this->saveAddress($employee, EmployeeAddress::PERMANENT, $data['permanent_address'] ?? null);
        $this->saveAddress($employee, EmployeeAddress::TEMPORARY, $data['has_temporary_address'] ? ($data['temporary_address'] ?? null) : null);
    }

    private function saveAddress(Employee $employee, string $type, ?array $data): void
    {
        $existing = $employee->addresses()->where('type', $type)->first();
        $values = [
            'address' => $data['address'] ?? null,
            'postal_code' => $data['postal_code'] ?? null,
            'city' => $data['city'] ?? null,
            'country_id' => $data['country_id'] ?? null,
        ];
        $isEmpty = collect($values)->filter(fn ($v) => filled($v))->except('country_id')->isEmpty();

        if ($isEmpty) {
            $existing?->delete();

            return;
        }

        $existing
            ? $existing->update($values)
            : $employee->addresses()->create(['type' => $type] + $values);
    }

    /** Seznam pogodb se sinhronizira: novi zapisi se dodajo, manjkajoči izbrišejo. */
    private function saveContracts(Employee $employee, array $contracts): void
    {
        $keepIds = [];
        foreach ($contracts as $data) {
            $values = collect($data)->only([
                'type', 'contract_number', 'start_date', 'end_date', 'probation_end_date',
                'notice_period_days', 'daily_hours', 'weekly_hours', 'notes',
            ])->all();

            if (! empty($data['id'])) {
                $contract = $employee->contracts()->findOrFail($data['id']);
                $contract->update($values);
            } else {
                $contract = $employee->contracts()->create($values);
            }
            $keepIds[] = $contract->id;
        }

        $employee->contracts()->whereNotIn('id', $keepIds)->get()->each->delete();
    }

    private function basicData(Employee $e): array
    {
        return [
            'employee_number' => $e->employee_number,
            'first_name' => $e->first_name,
            'last_name' => $e->last_name,
            'gender' => $e->gender,
            'email' => $e->email,
            'phone' => $e->phone,
            'work_phone' => $e->work_phone,
            'department_id' => $e->department_id,
            'job_title_id' => $e->job_title_id,
            'is_active' => $e->is_active,
            'notes' => $e->notes,
        ];
    }

    private function personalData(Employee $e): array
    {
        $address = fn (?EmployeeAddress $a) => [
            'address' => $a?->address,
            'postal_code' => $a?->postal_code,
            'city' => $a?->city,
            'country_id' => $a?->country_id,
        ];

        return [
            'emso' => $e->emso,
            'tax_number' => $e->tax_number,
            'date_of_birth' => $e->date_of_birth?->toDateString(),
            'place_of_birth' => $e->place_of_birth,
            'citizenship_country_id' => $e->citizenship_country_id,
            'iban' => $e->iban,
            'bank_name' => $e->bank_name,
            'permanent_address' => $address($e->permanentAddress),
            'has_temporary_address' => $e->temporaryAddress !== null,
            'temporary_address' => $address($e->temporaryAddress),
        ];
    }

    private function contractsData(Employee $e): array
    {
        return $e->contracts->map(fn (EmployeeContract $c) => [
            'id' => $c->id,
            'type' => $c->type->value,
            'contract_number' => $c->contract_number,
            'start_date' => $c->start_date->toDateString(),
            'end_date' => $c->end_date?->toDateString(),
            'probation_end_date' => $c->probation_end_date?->toDateString(),
            'notice_period_days' => $c->notice_period_days,
            'daily_hours' => $c->daily_hours !== null ? (float) $c->daily_hours : null,
            'weekly_hours' => $c->weekly_hours !== null ? (float) $c->weekly_hours : null,
            'notes' => $c->notes,
        ])->values()->all();
    }
}
