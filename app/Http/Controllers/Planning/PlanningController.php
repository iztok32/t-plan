<?php

namespace App\Http\Controllers\Planning;

use App\Http\Controllers\Controller;
use App\Models\AssignmentData;
use App\Models\Employee;
use App\Models\Equipment;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;

class PlanningController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'start' => ['nullable', 'date'],
            'resource_type' => ['nullable', 'in:all,employee,equipment'],
        ]);

        $resourceType = $validated['resource_type'] ?? 'all';

        $weekStart = isset($validated['start'])
            ? Carbon::parse($validated['start'])->startOfWeek(Carbon::MONDAY)
            : now()->startOfWeek(Carbon::MONDAY);
        $weekEnd = $weekStart->copy()->endOfWeek(Carbon::SUNDAY);

        $assignments = AssignmentData::with(['task:id,title', 'employee:id,first_name,last_name', 'equipment:id,name'])
            ->where('planned_start', '<', $weekEnd->copy()->addDay()->startOfDay())
            ->where('planned_end', '>', $weekStart->copy()->startOfDay())
            ->get()
            ->map(fn ($assignment) => $this->mapAssignment($assignment));

        return Inertia::render('Planning/Index', [
            'assignments' => $assignments,
            'employees' => $resourceType !== 'equipment'
                ? Employee::active()->orderBy('first_name')->orderBy('last_name')
                    ->get(['id', 'first_name', 'last_name'])
                    ->map(fn ($e) => ['id' => $e->id, 'full_name' => $e->full_name])
                : [],
            'equipment' => $resourceType !== 'employee'
                ? Equipment::active()->orderBy('name')->get(['id', 'name'])
                : [],
            'tasks' => Task::active()
                ->whereNotIn('status', ['completed', 'cancelled'])
                ->orderBy('title')
                ->get(['id', 'title']),
            'filters' => [
                'start' => $weekStart->toDateString(),
                'resource_type' => $resourceType,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validateAssignment($request);

        $conflicts = $this->findConflicts($validated);
        if ($conflicts->isNotEmpty() && ! $request->boolean('confirm_overlap')) {
            return response()->json(['conflicts' => $conflicts], 409);
        }

        $assignment = AssignmentData::create([
            ...$validated,
            'created_by' => auth()->id(),
        ]);

        return response()->json($this->mapAssignment($assignment->load(['task', 'employee', 'equipment'])), 201);
    }

    public function update(Request $request, AssignmentData $assignment)
    {
        $validated = $this->validateAssignment($request);

        $conflicts = $this->findConflicts($validated, $assignment->id);
        if ($conflicts->isNotEmpty() && ! $request->boolean('confirm_overlap')) {
            return response()->json(['conflicts' => $conflicts], 409);
        }

        $assignment->update($validated);

        return response()->json($this->mapAssignment($assignment->fresh(['task', 'employee', 'equipment'])));
    }

    public function destroy(AssignmentData $assignment)
    {
        $assignment->delete();

        return response()->json(['success' => true]);
    }

    private function validateAssignment(Request $request): array
    {
        return $request->validate([
            'task_id' => ['required', 'exists:tasks,id'],
            'employee_id' => ['nullable', 'required_without:equipment_id', 'exists:employees,id'],
            'equipment_id' => ['nullable', 'required_without:employee_id', 'exists:equipment,id'],
            'planned_start' => ['required', 'date'],
            'planned_end' => ['required', 'date', 'after:planned_start'],
            'notes' => ['nullable', 'string'],
        ]);
    }

    private function findConflicts(array $validated, ?int $ignoreId = null)
    {
        return AssignmentData::overlapping(
            $validated['task_id'],
            $validated['employee_id'] ?? null,
            $validated['equipment_id'] ?? null,
            $validated['planned_start'],
            $validated['planned_end'],
            $ignoreId
        )
            ->with(['task:id,title', 'employee:id,first_name,last_name', 'equipment:id,name'])
            ->get()
            ->map(fn ($a) => $this->mapAssignment($a));
    }

    private function mapAssignment(AssignmentData $assignment): array
    {
        return [
            'id' => $assignment->id,
            'task_id' => $assignment->task_id,
            'task_title' => $assignment->task?->title,
            'employee_id' => $assignment->employee_id,
            'employee_name' => $assignment->employee?->full_name,
            'equipment_id' => $assignment->equipment_id,
            'equipment_name' => $assignment->equipment?->name,
            'planned_start' => $assignment->planned_start,
            'planned_end' => $assignment->planned_end,
            'notes' => $assignment->notes,
        ];
    }
}
