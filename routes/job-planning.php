<?php

use Illuminate\Support\Facades\Route;

// Job Planning — Projekti
Route::middleware('permission:job-planning-projects.view')->group(function () {
    Route::get('job-planning/projects', [\App\Http\Controllers\JobPlanning\ProjectsController::class, 'index'])->name('job-planning-projects.index');
});
Route::middleware('permission:job-planning-projects.create')->group(function () {
    Route::post('job-planning/projects', [\App\Http\Controllers\JobPlanning\ProjectsController::class, 'store'])->name('job-planning-projects.store');
});
Route::middleware('permission:job-planning-projects.edit')->group(function () {
    Route::put('job-planning/projects/{project}', [\App\Http\Controllers\JobPlanning\ProjectsController::class, 'update'])->name('job-planning-projects.update');
    Route::patch('job-planning/projects/{project}', [\App\Http\Controllers\JobPlanning\ProjectsController::class, 'update']);
});
Route::middleware('permission:job-planning-projects.delete')->group(function () {
    Route::delete('job-planning/projects/{project}', [\App\Http\Controllers\JobPlanning\ProjectsController::class, 'destroy'])->name('job-planning-projects.destroy');
});

// Job Planning — Planiranje dela
Route::middleware('permission:job-planning-tasks.view')->group(function () {
    Route::get('job-planning/tasks', [\App\Http\Controllers\JobPlanning\TasksController::class, 'index'])->name('job-planning-tasks.index');
});
Route::middleware('permission:job-planning-tasks.create')->group(function () {
    Route::post('job-planning/tasks', [\App\Http\Controllers\JobPlanning\TasksController::class, 'store'])->name('job-planning-tasks.store');
});
Route::middleware('permission:job-planning-tasks.edit')->group(function () {
    Route::put('job-planning/tasks/{task}', [\App\Http\Controllers\JobPlanning\TasksController::class, 'update'])->name('job-planning-tasks.update');
    Route::patch('job-planning/tasks/{task}', [\App\Http\Controllers\JobPlanning\TasksController::class, 'update']);
});
Route::middleware('permission:job-planning-tasks.delete')->group(function () {
    Route::delete('job-planning/tasks/{task}', [\App\Http\Controllers\JobPlanning\TasksController::class, 'destroy'])->name('job-planning-tasks.destroy');
});
