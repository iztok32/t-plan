<?php

namespace App\Http\Requests\Employee;

use App\Enums\ContractType;
use App\Enums\EducationLevel;
use App\Models\Employee;
use App\Rules\Emso;
use App\Rules\TaxNumber;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Skupno shranjevanje kartice zaposlenega. Odjemalec pošlje samo spremenjene
 * sklope; vsak sklop zahteva svoje dovoljenje za urejanje.
 *
 * Ko so priložene datoteke, Inertia pošlje multipart/form-data, ki prazne
 * tabele izpusti. Zato odjemalec v `_sections` navede poslane sklope, manjkajoče
 * sezname pa dopolnimo s praznimi.
 */
class SaveEmployeeCardRequest extends FormRequest
{
    /** Sklop => dovoljenja, potrebna za urejanje (vsa morajo biti dodeljena). */
    public const SECTION_PERMISSIONS = [
        'basic' => ['employee-list.edit'],
        'personal' => ['employee-personal.view', 'employee-personal.edit'],
        'contracts' => ['employee-contracts.view', 'employee-contracts.edit'],
        'competences' => ['employee-list.edit'],
        'documents' => ['employee-documents.view', 'employee-documents.edit'],
    ];

    /** Dovoljene vrste prilog in največja velikost (KB). */
    private const FILE_RULES = ['file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,webp,doc,docx,xls,xlsx'];

    protected function prepareForValidation(): void
    {
        if (! is_array($this->input('_sections'))) {
            return;
        }

        $sections = $this->input('_sections');
        $defaults = [
            'contracts' => fn () => $this->input('contracts', []),
            'documents' => fn () => $this->input('documents', []),
            'competences' => fn () => [
                'education' => $this->input('competences.education', []),
                'qualifications' => $this->input('competences.qualifications', []),
            ],
        ];

        $merge = [];
        foreach ($defaults as $section => $value) {
            if (in_array($section, $sections, true)) {
                $merge[$section] = $value();
            }
        }
        $this->merge($merge);
    }

    public function authorize(): bool
    {
        $sections = $this->sections();
        if ($sections === []) {
            return false;
        }

        foreach ($sections as $section) {
            foreach (self::SECTION_PERMISSIONS[$section] as $permission) {
                if (! $this->user()->hasPermission($permission)) {
                    return false;
                }
            }
        }

        return true;
    }

    /** @return list<string> */
    public function sections(): array
    {
        $requested = $this->input('_sections');

        return array_values(array_filter(
            array_keys(self::SECTION_PERMISSIONS),
            fn (string $section) => is_array($requested)
                ? in_array($section, $requested, true)
                : $this->has($section),
        ));
    }

    public function rules(): array
    {
        /** @var Employee $employee */
        $employee = $this->route('employee');
        $sections = $this->sections();
        $rules = [];

        if (in_array('basic', $sections, true)) {
            $rules += [
                'basic' => ['required', 'array'],
                'basic.employee_number' => ['required', 'string', 'max:20', Rule::unique('employees', 'employee_number')->ignore($employee->id)->whereNull('deleted_at')],
                'basic.first_name' => ['required', 'string', 'max:100'],
                'basic.last_name' => ['required', 'string', 'max:100'],
                'basic.gender' => ['nullable', Rule::in(['m', 'f'])],
                'basic.email' => ['nullable', 'email', 'max:255'],
                'basic.phone' => ['nullable', 'string', 'max:30'],
                'basic.work_phone' => ['nullable', 'string', 'max:30'],
                'basic.department_id' => ['nullable', 'exists:departments,id'],
                'basic.job_title_id' => ['nullable', 'exists:job_titles,id'],
                'basic.is_active' => ['required', 'boolean'],
                'basic.notes' => ['nullable', 'string', 'max:5000'],
            ];
        }

        if (in_array('personal', $sections, true)) {
            $rules += [
                'personal' => ['required', 'array'],
                'personal.emso' => ['nullable', 'string', new Emso, Rule::unique('employees', 'emso')->ignore($employee->id)->whereNull('deleted_at')],
                'personal.tax_number' => ['nullable', 'string', new TaxNumber],
                'personal.date_of_birth' => ['nullable', 'date', 'before:today'],
                'personal.place_of_birth' => ['nullable', 'string', 'max:100'],
                'personal.citizenship_country_id' => ['nullable', 'exists:countries,id'],
                'personal.iban' => ['nullable', 'string', 'max:42', 'regex:/^[A-Z]{2}\d{2}[A-Z0-9 ]{11,38}$/i'],
                'personal.bank_name' => ['nullable', 'string', 'max:100'],
                'personal.has_temporary_address' => ['required', 'boolean'],
                ...$this->addressRules('personal.permanent_address'),
                ...$this->addressRules('personal.temporary_address'),
            ];
        }

        if (in_array('contracts', $sections, true)) {
            $rules += [
                'contracts' => ['present', 'array'],
                'contracts.*.id' => ['nullable', 'integer', Rule::exists('employee_contracts', 'id')->where('employee_id', $employee->id)->whereNull('deleted_at')],
                'contracts.*.type' => ['required', Rule::enum(ContractType::class)],
                'contracts.*.contract_number' => ['nullable', 'string', 'max:50'],
                'contracts.*.start_date' => ['required', 'date'],
                'contracts.*.end_date' => ['nullable', 'date', 'after_or_equal:contracts.*.start_date', 'required_if:contracts.*.type,'.ContractType::FixedTerm->value],
                'contracts.*.probation_end_date' => ['nullable', 'date', 'after_or_equal:contracts.*.start_date'],
                'contracts.*.notice_period_days' => ['nullable', 'integer', 'min:0', 'max:365'],
                'contracts.*.daily_hours' => ['nullable', 'numeric', 'min:0', 'max:24'],
                'contracts.*.weekly_hours' => ['nullable', 'numeric', 'min:0', 'max:168'],
                'contracts.*.notes' => ['nullable', 'string', 'max:2000'],
            ];
        }

        if (in_array('competences', $sections, true)) {
            $rules += [
                'competences' => ['required', 'array'],
                'competences.education' => ['present', 'array'],
                'competences.education.*.id' => ['nullable', 'integer', Rule::exists('employee_education', 'id')->where('employee_id', $employee->id)->whereNull('deleted_at')],
                'competences.education.*.degree_level' => ['required', Rule::enum(EducationLevel::class)],
                'competences.education.*.institution' => ['nullable', 'string', 'max:255'],
                'competences.education.*.field_of_study' => ['nullable', 'string', 'max:255'],
                'competences.qualifications' => ['present', 'array'],
                'competences.qualifications.*.id' => ['nullable', 'integer', Rule::exists('employee_qualifications', 'id')->where('employee_id', $employee->id)->whereNull('deleted_at')],
                'competences.qualifications.*.title' => ['required', 'string', 'max:255'],
                'competences.qualifications.*.issuer' => ['nullable', 'string', 'max:255'],
                'competences.qualifications.*.issued_at' => ['nullable', 'date'],
                'competences.qualifications.*.expires_at' => ['nullable', 'date', 'after_or_equal:competences.qualifications.*.issued_at'],
                'competences.qualifications.*.notes' => ['nullable', 'string', 'max:2000'],
                'competences.qualifications.*.file' => ['nullable', ...self::FILE_RULES],
                'competences.qualifications.*.remove_file' => ['nullable', 'boolean'],
            ];
        }

        if (in_array('documents', $sections, true)) {
            $rules += [
                'documents' => ['present', 'array'],
                'documents.*.id' => ['nullable', 'integer', Rule::exists('employee_documents', 'id')->where('employee_id', $employee->id)->whereNull('deleted_at')],
                'documents.*.document_type_id' => ['required', 'integer', Rule::exists('document_types', 'id')->whereNull('deleted_at')],
                'documents.*.title' => ['required', 'string', 'max:255'],
                'documents.*.valid_from' => ['required', 'date'],
                'documents.*.valid_to' => ['nullable', 'date', 'after_or_equal:documents.*.valid_from'],
                'documents.*.notes' => ['nullable', 'string', 'max:2000'],
                'documents.*.file' => ['nullable', ...self::FILE_RULES],
                'documents.*.remove_file' => ['nullable', 'boolean'],
            ];
        }

        return $rules;
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                // Nov dokument mora imeti datoteko, obstoječemu je ni mogoče le odstraniti.
                if (! in_array('documents', $this->sections(), true)) {
                    return;
                }
                foreach ($this->input('documents', []) as $i => $doc) {
                    $hasNewFile = $this->hasFile("documents.{$i}.file");
                    $isNew = empty($doc['id']);
                    if (($isNew || filter_var($doc['remove_file'] ?? false, FILTER_VALIDATE_BOOLEAN)) && ! $hasNewFile) {
                        $validator->errors()->add("documents.{$i}.file", __('Please attach the document file.'));
                    }
                }
            },
            function (Validator $validator) {
                if (! in_array('contracts', $this->sections(), true)) {
                    return;
                }
                $contracts = collect($this->input('contracts', []))
                    ->map(fn ($c, $i) => ['i' => $i, 'start' => $c['start_date'] ?? null, 'end' => ($c['end_date'] ?? null) ?: '9999-12-31'])
                    ->filter(fn ($c) => $c['start'])
                    ->sortBy('start')
                    ->values();

                for ($k = 1; $k < $contracts->count(); $k++) {
                    if ($contracts[$k]['start'] <= $contracts[$k - 1]['end']) {
                        $validator->errors()->add("contracts.{$contracts[$k]['i']}.start_date", __('Contracts must not overlap.'));
                    }
                }
            },
        ];
    }

    /** @return array<string, array<int, mixed>> */
    private function addressRules(string $prefix): array
    {
        return [
            $prefix => ['nullable', 'array'],
            "{$prefix}.address" => ['nullable', 'string', 'max:255'],
            "{$prefix}.postal_code" => ['nullable', 'string', 'max:10'],
            "{$prefix}.city" => ['nullable', 'string', 'max:100'],
            "{$prefix}.country_id" => ['nullable', 'exists:countries,id'],
        ];
    }

    public function attributes(): array
    {
        return [
            'basic.employee_number' => __('Employee number'),
            'basic.first_name' => __('First name'),
            'basic.last_name' => __('Last name'),
            'basic.email' => __('Email'),
            'personal.emso' => __('EMŠO'),
            'personal.tax_number' => __('Tax number'),
            'personal.iban' => __('IBAN'),
            'personal.date_of_birth' => __('Date of birth'),
            'contracts.*.type' => __('Contract type'),
            'contracts.*.start_date' => __('Start date'),
            'contracts.*.end_date' => __('End date'),
            'contracts.*.probation_end_date' => __('End of probation'),
            'competences.education.*.degree_level' => __('Education level'),
            'competences.qualifications.*.title' => __('Title'),
            'competences.qualifications.*.expires_at' => __('Valid until'),
            'competences.qualifications.*.file' => __('Attachment'),
            'documents.*.document_type_id' => __('Document type'),
            'documents.*.title' => __('Title'),
            'documents.*.valid_from' => __('Valid from'),
            'documents.*.valid_to' => __('Valid until'),
            'documents.*.file' => __('File'),
        ];
    }
}
