<?php

namespace App\Http\Controllers\Codebook;

use App\Http\Controllers\Controller;
use App\Models\JobTitle;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class JobTitlesController extends Controller
{
    public function index()
    {
        $jobTitles = JobTitle::withTrashed()
            ->orderBy('name')
            ->get()
            ->map(fn($j) => [
                'id'          => $j->id,
                'name'        => $j->name,
                'description' => $j->description,
                'is_active'   => $j->is_active,
                'deleted_at'  => $j->deleted_at,
                'employees_count' => $j->employees()->count(),
            ]);

        return Inertia::render('Codebook/JobTitles/Index', [
            'jobTitles' => $jobTitles,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name'        => ['required', 'string', 'max:150', Rule::unique('job_titles')->whereNull('deleted_at')],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active'   => ['boolean'],
        ]);

        JobTitle::create([
            'name'        => $request->name,
            'description' => $request->description,
            'is_active'   => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('success', __('Job title created successfully.'));
    }

    public function update(Request $request, JobTitle $jobTitle)
    {
        $request->validate([
            'name'        => ['required', 'string', 'max:150', Rule::unique('job_titles')->ignore($jobTitle->id)->whereNull('deleted_at')],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active'   => ['boolean'],
        ]);

        $jobTitle->update([
            'name'        => $request->name,
            'description' => $request->description,
            'is_active'   => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('success', __('Job title updated successfully.'));
    }

    public function destroy(JobTitle $jobTitle)
    {
        $jobTitle->delete();

        return redirect()->back()->with('success', __('Job title deleted successfully.'));
    }
}
