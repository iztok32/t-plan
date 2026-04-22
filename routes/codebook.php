<?php

use Illuminate\Support\Facades\Route;

// Codebook — Šifranti
Route::middleware('permission:codebook-departments.view')->group(function () {
    Route::get('codebook/departments', [\App\Http\Controllers\Codebook\DepartmentsController::class, 'index'])->name('codebook-departments.index');
});
Route::middleware('permission:codebook-departments.create')->group(function () {
    Route::post('codebook/departments', [\App\Http\Controllers\Codebook\DepartmentsController::class, 'store'])->name('codebook-departments.store');
});
Route::middleware('permission:codebook-departments.edit')->group(function () {
    Route::put('codebook/departments/{department}', [\App\Http\Controllers\Codebook\DepartmentsController::class, 'update'])->name('codebook-departments.update');
    Route::patch('codebook/departments/{department}', [\App\Http\Controllers\Codebook\DepartmentsController::class, 'update']);
});
Route::middleware('permission:codebook-departments.delete')->group(function () {
    Route::delete('codebook/departments/{department}', [\App\Http\Controllers\Codebook\DepartmentsController::class, 'destroy'])->name('codebook-departments.destroy');
});

Route::middleware('permission:codebook-job-titles.view')->group(function () {
    Route::get('codebook/job-titles', [\App\Http\Controllers\Codebook\JobTitlesController::class, 'index'])->name('codebook-job-titles.index');
});
Route::middleware('permission:codebook-job-titles.create')->group(function () {
    Route::post('codebook/job-titles', [\App\Http\Controllers\Codebook\JobTitlesController::class, 'store'])->name('codebook-job-titles.store');
});
Route::middleware('permission:codebook-job-titles.edit')->group(function () {
    Route::put('codebook/job-titles/{jobTitle}', [\App\Http\Controllers\Codebook\JobTitlesController::class, 'update'])->name('codebook-job-titles.update');
    Route::patch('codebook/job-titles/{jobTitle}', [\App\Http\Controllers\Codebook\JobTitlesController::class, 'update']);
});
Route::middleware('permission:codebook-job-titles.delete')->group(function () {
    Route::delete('codebook/job-titles/{jobTitle}', [\App\Http\Controllers\Codebook\JobTitlesController::class, 'destroy'])->name('codebook-job-titles.destroy');
});
