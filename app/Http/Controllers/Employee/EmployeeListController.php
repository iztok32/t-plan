<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Employee\StoreEmployeeRequest;
use App\Models\Department;
use App\Models\Employee;
use App\Models\JobTitle;
use App\Services\EmployeeCompletenessService;
use App\Services\EmployeeExpiryService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class EmployeeListController extends Controller
{
    public function index(Request $request, EmployeeExpiryService $expiry, EmployeeCompletenessService $completeness)
    {
        $showInactive = $request->boolean('show_inactive', false);
        $canViewContracts = $request->user()->hasPermission('employee-contracts.view');
        $alerts = $expiry->items($request->user())->groupBy('employee_id');
        $checkedSections = $completeness->checkedSections($request->user());

        $query = Employee::with(['department', 'jobTitle'])
            ->when($canViewContracts, fn ($q) => $q->with('currentContract'))
            ->orderBy('last_name')
            ->orderBy('first_name');

        if (! $showInactive) {
            $query->where('is_active', true);
        }

        $employees = $query->get();
        $completeness->load($employees, $checkedSections);

        $employees = $employees->map(fn (Employee $e) => [
            'id' => $e->id,
            'employee_number' => $e->employee_number,
            'full_name' => $e->full_name,
            'email' => $e->email,
            'phone' => $e->phone,
            'department_name' => $e->department?->name,
            'job_title_name' => $e->jobTitle?->name,
            'contract_type' => $canViewContracts ? $e->currentContract?->type->value : null,
            'is_active' => $e->is_active,
            'alerts' => [
                'expired' => $alerts->get($e->id)?->where('status', EmployeeExpiryService::EXPIRED)->count() ?? 0,
                'expiring' => $alerts->get($e->id)?->where('status', EmployeeExpiryService::EXPIRING)->count() ?? 0,
            ],
            'missing' => $completeness->missing($e, $checkedSections),
        ]);

        return Inertia::render('Employee/EmployeeList/Index', [
            'employees' => $employees,
            'showInactive' => $showInactive,
            'canViewContracts' => $canViewContracts,
            'departments' => Department::active()->orderBy('name')->get(['id', 'name']),
            'jobTitles' => JobTitle::active()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(StoreEmployeeRequest $request)
    {
        $validated = $request->validated();
        $validated['employee_number'] = $validated['employee_number'] ?? Employee::generateEmployeeNumber();
        $validated['is_active'] = true;

        $employee = Employee::create($validated);

        return redirect()
            ->route('employee-list.show', $employee)
            ->with('success', __('Employee created successfully.'));
    }

    public function destroy(Employee $employee)
    {
        $employee->delete();

        return redirect()->route('employee-list.index')->with('success', __('Employee deleted successfully.'));
    }
}
