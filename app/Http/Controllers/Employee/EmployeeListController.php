<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\Employee;
use App\Models\JobTitle;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class EmployeeListController extends Controller
{
    public function index(Request $request)
    {
        $showInactive = $request->boolean('show_inactive', false);

        $query = Employee::with(['department', 'jobTitle'])
            ->orderBy('last_name')
            ->orderBy('first_name');

        if (!$showInactive) {
            $query->where('is_active', true);
        }

        $employees = $query->get()->map(fn($e) => $this->mapEmployee($e));

        return Inertia::render('Employee/EmployeeList/Index', [
            'employees'   => $employees,
            'showInactive' => $showInactive,
            'departments' => Department::active()->orderBy('name')->get(['id', 'name']),
            'jobTitles'   => JobTitle::active()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        if (empty($validated['employee_number'])) {
            $validated['employee_number'] = Employee::generateEmployeeNumber();
        }

        $validated['is_active'] = $validated['is_active'] ?? true;

        Employee::create($validated);

        return redirect()->back()->with('success', __('Employee created successfully.'));
    }

    public function update(Request $request, Employee $employee)
    {
        $validated = $request->validate($this->rules($employee->id));

        $employee->update($validated);

        return redirect()->back()->with('success', __('Employee updated successfully.'));
    }

    public function destroy(Employee $employee)
    {
        $employee->delete();

        return redirect()->back()->with('success', __('Employee deleted successfully.'));
    }

    private function rules(?int $ignoreId = null): array
    {
        return [
            'employee_number'       => ['nullable', 'string', 'max:20', Rule::unique('employees')->ignore($ignoreId)->whereNull('deleted_at')],
            'first_name'            => ['required', 'string', 'max:100'],
            'last_name'             => ['required', 'string', 'max:100'],
            'gender'                => ['nullable', Rule::in(['m', 'f'])],
            'date_of_birth'         => ['nullable', 'date'],
            'place_of_birth'        => ['nullable', 'string', 'max:100'],
            'emso'                  => ['nullable', 'string', 'max:13', Rule::unique('employees')->ignore($ignoreId)->whereNull('deleted_at')],
            'tax_number'            => ['nullable', 'string', 'max:20'],
            'email'                 => ['nullable', 'email', 'max:255'],
            'phone'                 => ['nullable', 'string', 'max:30'],
            'address'               => ['nullable', 'string', 'max:255'],
            'city'                  => ['nullable', 'string', 'max:100'],
            'postal_code'           => ['nullable', 'string', 'max:10'],
            'country'               => ['nullable', 'string', 'max:100'],
            'department_id'         => ['nullable', 'exists:departments,id'],
            'job_title_id'          => ['nullable', 'exists:job_titles,id'],
            'employment_type'       => ['required', Rule::in(['full_time', 'part_time', 'contract', 'temporary', 'other'])],
            'employment_start_date' => ['nullable', 'date'],
            'employment_end_date'   => ['nullable', 'date', 'after_or_equal:employment_start_date'],
            'notes'                 => ['nullable', 'string'],
            'is_active'             => ['boolean'],
        ];
    }

    private function mapEmployee(Employee $e): array
    {
        return [
            'id'                    => $e->id,
            'employee_number'       => $e->employee_number,
            'first_name'            => $e->first_name,
            'last_name'             => $e->last_name,
            'full_name'             => $e->full_name,
            'gender'                => $e->gender,
            'date_of_birth'         => $e->date_of_birth?->format('Y-m-d'),
            'place_of_birth'        => $e->place_of_birth,
            'emso'                  => $e->emso,
            'tax_number'            => $e->tax_number,
            'email'                 => $e->email,
            'phone'                 => $e->phone,
            'address'               => $e->address,
            'city'                  => $e->city,
            'postal_code'           => $e->postal_code,
            'country'               => $e->country,
            'department_id'         => $e->department_id,
            'department_name'       => $e->department?->name,
            'job_title_id'          => $e->job_title_id,
            'job_title_name'        => $e->jobTitle?->name,
            'employment_type'       => $e->employment_type,
            'employment_start_date' => $e->employment_start_date?->format('Y-m-d'),
            'employment_end_date'   => $e->employment_end_date?->format('Y-m-d'),
            'notes'                 => $e->notes,
            'is_active'             => $e->is_active,
            'created_at'            => $e->created_at,
            'deleted_at'            => $e->deleted_at,
        ];
    }
}
