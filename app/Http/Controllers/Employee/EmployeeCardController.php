<?php

namespace App\Http\Controllers\Employee;

use App\Enums\ContractType;
use App\Enums\EducationLevel;
use App\Enums\WorkPermitType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Employee\SaveEmployeeCardRequest;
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
use App\Services\EmployeeCompletenessService;
use App\Services\EmployeeExpiryService;
use App\Services\EmployeeHistoryService;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\MediaLibrary\HasMedia;

/**
 * Kartica zaposlenega. Sklopi z občutljivimi podatki se odjemalcu pošljejo
 * samo, če ima uporabnik ustrezno dovoljenje za ogled.
 */
class EmployeeCardController extends Controller
{
    public function __construct(
        private readonly EmployeeExpiryService $expiry,
        private readonly EmployeeCompletenessService $completeness,
        private readonly EmployeeHistoryService $history,
    ) {}

    public function show(Request $request, Employee $employee): Response
    {
        $user = $request->user();
        $can = fn (string $permission) => $user->hasPermission($permission);

        $permissions = [
            'basic' => ['view' => true, 'edit' => $can('employee-list.edit')],
            'personal' => ['view' => $can('employee-personal.view'), 'edit' => $can('employee-personal.view') && $can('employee-personal.edit')],
            'contracts' => ['view' => $can('employee-contracts.view'), 'edit' => $can('employee-contracts.view') && $can('employee-contracts.edit')],
            'competences' => ['view' => true, 'edit' => $can('employee-list.edit')],
            'documents' => ['view' => $can('employee-documents.view'), 'edit' => $can('employee-documents.view') && $can('employee-documents.edit')],
            'family' => ['view' => $can('employee-family.view'), 'edit' => $can('employee-family.view') && $can('employee-family.edit')],
            'permits' => ['view' => $can('employee-permits.view'), 'edit' => $can('employee-permits.view') && $can('employee-permits.edit')],
        ];

        $employee->load(['department:id,name', 'jobTitle:id,name']);

        $sections = ['basic' => $this->basicData($employee)];
        if ($permissions['personal']['view']) {
            $sections['personal'] = $this->personalData($employee);
        }
        if ($permissions['contracts']['view']) {
            $sections['contracts'] = $this->contractsData($employee);
        }
        $sections['competences'] = $this->competencesData($employee);
        if ($permissions['documents']['view']) {
            $sections['documents'] = $this->documentsData($employee);
        }
        if ($permissions['family']['view']) {
            $sections['family'] = $this->familyData($employee);
        }
        if ($permissions['permits']['view']) {
            $sections['permits'] = $this->permitsData($employee);
        }

        $checkedSections = $this->completeness->checkedSections($user);
        $this->completeness->load(new EloquentCollection([$employee]), $checkedSections);

        return Inertia::render('Employee/EmployeeCard/Show', [
            'missing' => $this->completeness->missing($employee, $checkedSections),
            'history' => Inertia::optional(fn () => $this->history->for($employee, $user)),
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
                'countries' => $permissions['personal']['view'] || $permissions['permits']['view']
                    ? Country::active()->ordered()->get(['id', 'code', 'name'])
                    : [],
                'contractTypes' => ContractType::options(),
                'workPermitTypes' => WorkPermitType::options(),
                'educationLevels' => EducationLevel::options(),
                'documentTypes' => $permissions['documents']['view']
                    ? DocumentType::active()->orderBy('name')->get(['id', 'name'])
                    : [],
                'expiryWarningDays' => $this->expiry->warningDays(),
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
            if (isset($validated['competences'])) {
                $this->syncRows($employee->education(), $validated['competences']['education'], ['degree_level', 'institution', 'field_of_study']);
                $this->syncRows($employee->qualifications(), $validated['competences']['qualifications'], ['title', 'issuer', 'issued_at', 'expires_at', 'notes'], withAttachment: true);
            }
            if (array_key_exists('documents', $validated)) {
                $this->syncRows($employee->documents(), $validated['documents'], ['document_type_id', 'title', 'valid_from', 'valid_to', 'notes'], withAttachment: true);
            }
            if (isset($validated['family'])) {
                $this->syncRows($employee->emergencyContacts(), $validated['family']['emergency_contacts'], ['full_name', 'relation', 'phone', 'is_primary']);
                $this->syncRows($employee->children(), $validated['family']['children'], ['full_name', 'birth_date']);
            }
            if (isset($validated['permits'])) {
                $this->syncRows($employee->workPermits(), $validated['permits']['work_permits'], ['type', 'number', 'issued_at', 'valid_to', 'notes'], withAttachment: true);
                $this->syncRows($employee->foreignAssignments(), $validated['permits']['assignments'], ['country_id', 'from_date', 'to_date', 'a1_number', 'notes'], withAttachment: true);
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

    /**
     * Sinhronizira seznam zapisov: posodobi obstoječe, doda nove in izbriše manjkajoče.
     * Pri zapisih s prilogo naloži novo datoteko ali odstrani obstoječo.
     *
     * @param  HasMany<Model, Employee>  $relation
     * @param  list<string>  $fields
     */
    private function syncRows(HasMany $relation, array $rows, array $fields, bool $withAttachment = false): void
    {
        $keepIds = [];
        foreach ($rows as $data) {
            $values = collect($data)->only($fields)->all();
            $model = ! empty($data['id'])
                ? tap($relation->clone()->findOrFail($data['id']))->update($values)
                : $relation->create($values);
            $keepIds[] = $model->id;

            if ($withAttachment) {
                if (($data['file'] ?? null) instanceof UploadedFile) {
                    $model->addMedia($data['file'])->toMediaCollection(EmployeeDocument::ATTACHMENT_COLLECTION);
                } elseif (! empty($data['remove_file'])) {
                    $model->clearMediaCollection(EmployeeDocument::ATTACHMENT_COLLECTION);
                }
            }
        }

        $relation->clone()->whereNotIn('id', $keepIds)->get()->each->delete();
    }

    /** @return array{id: int, name: string, size: int, url: string}|null */
    private function attachmentData(Employee $employee, HasMedia $model): ?array
    {
        $media = $model->attachment();

        return $media ? [
            'id' => $media->id,
            'name' => $media->file_name,
            'size' => $media->size,
            'url' => route('employee-list.files.show', [$employee, $media]),
        ] : null;
    }

    private function competencesData(Employee $e): array
    {
        return [
            'education' => $e->education->map(fn (EmployeeEducation $ed) => [
                'id' => $ed->id,
                'degree_level' => $ed->degree_level->value,
                'institution' => $ed->institution,
                'field_of_study' => $ed->field_of_study,
            ])->values()->all(),
            'qualifications' => $e->qualifications()->with('media')->get()->map(fn (EmployeeQualification $q) => [
                'id' => $q->id,
                'title' => $q->title,
                'issuer' => $q->issuer,
                'issued_at' => $q->issued_at?->toDateString(),
                'expires_at' => $q->expires_at?->toDateString(),
                'notes' => $q->notes,
                'attachment' => $this->attachmentData($e, $q),
                'file' => null,
                'remove_file' => false,
            ])->values()->all(),
        ];
    }

    private function documentsData(Employee $e): array
    {
        return $e->documents()->with('media')->get()->map(fn (EmployeeDocument $d) => [
            'id' => $d->id,
            'document_type_id' => $d->document_type_id,
            'title' => $d->title,
            'valid_from' => $d->valid_from->toDateString(),
            'valid_to' => $d->valid_to?->toDateString(),
            'notes' => $d->notes,
            'attachment' => $this->attachmentData($e, $d),
            'file' => null,
            'remove_file' => false,
        ])->values()->all();
    }

    private function familyData(Employee $e): array
    {
        return [
            'emergency_contacts' => $e->emergencyContacts->map(fn (EmployeeEmergencyContact $c) => [
                'id' => $c->id,
                'full_name' => $c->full_name,
                'relation' => $c->relation,
                'phone' => $c->phone,
                'is_primary' => $c->is_primary,
            ])->values()->all(),
            'children' => $e->children->map(fn (EmployeeChild $c) => [
                'id' => $c->id,
                'full_name' => $c->full_name,
                'birth_date' => $c->birth_date->toDateString(),
            ])->values()->all(),
        ];
    }

    private function permitsData(Employee $e): array
    {
        return [
            'work_permits' => $e->workPermits()->with('media')->get()->map(fn (EmployeeWorkPermit $p) => [
                'id' => $p->id,
                'type' => $p->type->value,
                'number' => $p->number,
                'issued_at' => $p->issued_at?->toDateString(),
                'valid_to' => $p->valid_to?->toDateString(),
                'notes' => $p->notes,
                'attachment' => $this->attachmentData($e, $p),
                'file' => null,
                'remove_file' => false,
            ])->values()->all(),
            'assignments' => $e->foreignAssignments()->with('media')->get()->map(fn (EmployeeForeignAssignment $a) => [
                'id' => $a->id,
                'country_id' => $a->country_id,
                'from_date' => $a->from_date->toDateString(),
                'to_date' => $a->to_date->toDateString(),
                'a1_number' => $a->a1_number,
                'notes' => $a->notes,
                'attachment' => $this->attachmentData($e, $a),
                'file' => null,
                'remove_file' => false,
            ])->values()->all(),
        ];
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
