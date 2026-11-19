<?php

namespace App\Http\Requests\Employee;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Hitro dodajanje zaposlenega s seznama; ostali podatki se vnesejo na kartici.
 */
class StoreEmployeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // dovoljenje preverja middleware permission:employee-list.create
    }

    public function rules(): array
    {
        return [
            'employee_number' => ['nullable', 'string', 'max:20', Rule::unique('employees')->whereNull('deleted_at')],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'job_title_id' => ['nullable', 'exists:job_titles,id'],
        ];
    }
}
