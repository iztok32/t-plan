<?php

namespace App\Http\Controllers\Attendance;

use App\Http\Controllers\Controller;
use App\Models\AttendanceIntervalType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class IntervalTypesController extends Controller
{
    public function index()
    {
        $types = AttendanceIntervalType::withTrashed()
            ->with('dependsOn:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn ($type) => [
                'id' => $type->id,
                'name' => $type->name,
                'depends_on_id' => $type->depends_on_id,
                'depends_on_name' => $type->dependsOn?->name,
                'is_primary' => $type->is_primary,
                'is_active' => $type->is_active,
                'deleted_at' => $type->deleted_at,
            ]);

        return Inertia::render('Attendance/IntervalTypes/Index', [
            'types' => $types,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());
        AttendanceIntervalType::create($validated);

        return redirect()->back()->with('success', __('Interval type saved successfully.'));
    }

    public function update(Request $request, AttendanceIntervalType $intervalType)
    {
        $validated = $request->validate($this->rules($intervalType->id));

        if ($intervalType->is_primary && ! ($validated['is_primary'] ?? false)) {
            $dependentExists = AttendanceIntervalType::where('depends_on_id', $intervalType->id)->exists();
            if ($dependentExists) {
                return back()->withErrors([
                    'is_primary' => __('Ni mogoče odstraniti oznake glavni interval, ker so od njega odvisni drugi tipi.'),
                ])->withInput();
            }
        }

        $intervalType->update($validated);

        return redirect()->back()->with('success', __('Interval type saved successfully.'));
    }

    public function destroy(AttendanceIntervalType $intervalType)
    {
        $intervalType->delete();

        return redirect()->back()->with('success', __('Interval type deleted successfully.'));
    }

    private function rules(?int $ignoreId = null): array
    {
        return [
            'name' => [
                'required', 'string', 'max:150',
                Rule::unique('attendance_interval_types')->ignore($ignoreId)->whereNull('deleted_at'),
            ],
            'depends_on_id' => [
                'nullable',
                'prohibited_if:is_primary,true',
                Rule::exists('attendance_interval_types', 'id')->whereNull('deleted_at'),
                Rule::notIn([$ignoreId]),
            ],
            'is_primary' => ['boolean'],
            'is_active' => ['boolean'],
        ];
    }
}
