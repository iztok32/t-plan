<?php

namespace App\Http\Controllers\JobPlanning;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TasksController extends Controller
{
    public function index()
    {
        $tasks = Task::with(['allChildren.allChildren', 'assignee', 'project'])
            ->roots()
            ->orderBy('sort_order')
            ->orderBy('created_at')
            ->get()
            ->map(fn($t) => $this->mapTask($t, true));

        $users = User::where('is_active', true)
            ->whereNull('deleted_at')
            ->orderBy('name')
            ->get(['id', 'name']);

        $allTasks = Task::whereNull('deleted_at')
            ->orderBy('title')
            ->get(['id', 'title', 'parent_id']);

        $projects = Project::active()
            ->orderByRaw('is_system DESC')
            ->orderBy('name')
            ->get(['id', 'name', 'is_system']);

        $defaultProjectId = Project::where('is_system', true)->value('id');

        return Inertia::render('JobPlanning/Tasks/Index', [
            'tasks'            => $tasks,
            'users'            => $users,
            'allTasks'         => $allTasks,
            'projects'         => $projects,
            'defaultProjectId' => $defaultProjectId,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());
        $validated['created_by'] = auth()->id();

        // Subtasks always inherit parent's project
        if (!empty($validated['parent_id'])) {
            $parent = Task::find($validated['parent_id']);
            $validated['project_id'] = $parent?->project_id;
        }

        // Root tasks fall back to the system project if none selected
        if (empty($validated['project_id'])) {
            $validated['project_id'] = Project::where('is_system', true)->value('id');
        }

        Task::create($validated);

        return redirect()->back()->with('success', __('Task created successfully.'));
    }

    public function update(Request $request, Task $task)
    {
        $validated = $request->validate($this->rules($task->id));

        if (isset($validated['status'])) {
            if ($validated['status'] === 'completed' && !$task->completed_at) {
                $validated['completed_at'] = now();
            } elseif ($validated['status'] !== 'completed') {
                $validated['completed_at'] = null;
            }
        }

        // Subtasks always inherit parent's project; only root tasks may change it
        if (!empty($task->parent_id)) {
            $parent = Task::find($task->parent_id);
            $validated['project_id'] = $parent?->project_id;
        }

        $task->update($validated);

        // If root task's project changed, cascade to all descendants
        if (empty($task->parent_id) && isset($validated['project_id'])) {
            $this->cascadeProject($task, $validated['project_id']);
        }

        return redirect()->back()->with('success', __('Task updated successfully.'));
    }

    public function destroy(Task $task)
    {
        $task->delete();

        return redirect()->back()->with('success', __('Task deleted successfully.'));
    }

    private function cascadeProject(Task $task, int $projectId): void
    {
        foreach ($task->children as $child) {
            $child->update(['project_id' => $projectId]);
            $this->cascadeProject($child, $projectId);
        }
    }

    private function rules(?int $ignoreId = null): array
    {
        return [
            'parent_id'   => ['nullable', 'exists:tasks,id', function ($attr, $val, $fail) use ($ignoreId) {
                if ($val && $val == $ignoreId) $fail('Task cannot be its own parent.');
            }],
            'project_id'  => ['nullable', 'exists:projects,id'],
            'title'       => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status'      => ['required', Rule::in(['draft', 'open', 'in_progress', 'on_hold', 'completed', 'cancelled'])],
            'priority'    => ['required', Rule::in(['low', 'normal', 'high', 'urgent'])],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'due_date'    => ['nullable', 'date'],
            'sort_order'  => ['nullable', 'integer'],
            'is_active'   => ['boolean'],
        ];
    }

    private function mapTask(Task $t, bool $withChildren = false): array
    {
        $data = [
            'id'           => $t->id,
            'parent_id'    => $t->parent_id,
            'project_id'   => $t->project_id,
            'project_name' => $t->project?->name,
            'title'        => $t->title,
            'description'  => $t->description,
            'status'       => $t->status,
            'priority'     => $t->priority,
            'assigned_to'  => $t->assigned_to,
            'assignee_name' => $t->assignee?->name,
            'created_by'   => $t->created_by,
            'due_date'     => $t->due_date?->format('Y-m-d'),
            'completed_at' => $t->completed_at?->format('Y-m-d H:i'),
            'sort_order'   => $t->sort_order,
            'is_active'    => $t->is_active,
            'created_at'   => $t->created_at,
            'deleted_at'   => $t->deleted_at,
        ];

        if ($withChildren) {
            $data['children'] = $t->children->map(fn($c) => $this->mapTask($c, true))->values()->all();
        }

        return $data;
    }
}
