<?php

use Illuminate\Support\Facades\Route;

// Planning — Razpored dela (zaposleni + oprema)
Route::middleware('permission:planning.view')->group(function () {
    Route::get('planning', [\App\Http\Controllers\Planning\PlanningController::class, 'index'])->name('planning.index');
});
Route::middleware('permission:planning.create')->group(function () {
    Route::post('planning/assignments', [\App\Http\Controllers\Planning\PlanningController::class, 'store'])->name('planning.assignments.store');
});
Route::middleware('permission:planning.edit')->group(function () {
    Route::put('planning/assignments/{assignment}', [\App\Http\Controllers\Planning\PlanningController::class, 'update'])->name('planning.assignments.update');
    Route::patch('planning/assignments/{assignment}', [\App\Http\Controllers\Planning\PlanningController::class, 'update']);
});
Route::middleware('permission:planning.delete')->group(function () {
    Route::delete('planning/assignments/{assignment}', [\App\Http\Controllers\Planning\PlanningController::class, 'destroy'])->name('planning.assignments.destroy');
});
