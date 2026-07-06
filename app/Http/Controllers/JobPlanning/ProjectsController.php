<?php

namespace App\Http\Controllers\JobPlanning;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ProjectsController extends Controller
{
    public function index()
    {
        $projects = Project::withCount('tasks')
            ->withTrashed()
            ->orderByRaw('is_system DESC')
            ->orderBy('name')
            ->get()
            ->map(fn($p) => [
                'id'          => $p->id,
                'name'        => $p->name,
                'description' => $p->description,
                'is_system'   => $p->is_system,
                'is_active'   => $p->is_active,
                'tasks_count' => $p->tasks_count,
                'deleted_at'  => $p->deleted_at,
            ]);

        return Inertia::render('JobPlanning/Projects/Index', [
            'projects' => $projects,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());
        Project::create($validated);

        return redirect()->back()->with('success', __('Project created successfully.'));
    }

    public function update(Request $request, Project $project)
    {
        $validated = $request->validate($this->rules($project->id));
        $project->update($validated);

        return redirect()->back()->with('success', __('Project updated successfully.'));
    }

    public function destroy(Project $project)
    {
        if ($project->is_system) {
            return redirect()->back()->withErrors(['error' => 'Sistemskega projekta ni mogoče izbrisati.']);
        }

        $project->delete();

        return redirect()->back()->with('success', __('Project deleted successfully.'));
    }

    private function rules(?int $ignoreId = null): array
    {
        return [
            'name'        => ['required', 'string', 'max:255', Rule::unique('projects', 'name')->whereNull('deleted_at')->ignore($ignoreId)],
            'description' => ['nullable', 'string'],
            'is_active'   => ['boolean'],
        ];
    }
}
