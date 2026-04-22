<?php

namespace App\Http\Controllers\Codebook;

use App\Http\Controllers\Controller;
use App\Models\Department;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class DepartmentsController extends Controller
{
    public function index()
    {
        $departments = Department::withTrashed()
            ->orderBy('name')
            ->get()
            ->map(fn($d) => [
                'id'          => $d->id,
                'name'        => $d->name,
                'description' => $d->description,
                'is_active'   => $d->is_active,
                'deleted_at'  => $d->deleted_at,
                'employees_count' => $d->employees()->count(),
            ]);

        return Inertia::render('Codebook/Departments/Index', [
            'departments' => $departments,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name'        => ['required', 'string', 'max:150', Rule::unique('departments')->whereNull('deleted_at')],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active'   => ['boolean'],
        ]);

        Department::create([
            'name'        => $request->name,
            'description' => $request->description,
            'is_active'   => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('success', __('Department created successfully.'));
    }

    public function update(Request $request, Department $department)
    {
        $request->validate([
            'name'        => ['required', 'string', 'max:150', Rule::unique('departments')->ignore($department->id)->whereNull('deleted_at')],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active'   => ['boolean'],
        ]);

        $department->update([
            'name'        => $request->name,
            'description' => $request->description,
            'is_active'   => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('success', __('Department updated successfully.'));
    }

    public function destroy(Department $department)
    {
        $department->delete();

        return redirect()->back()->with('success', __('Department deleted successfully.'));
    }
}
