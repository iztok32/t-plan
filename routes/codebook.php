<?php

use App\Http\Controllers\Codebook\DepartmentsController;
use App\Http\Controllers\Codebook\DocumentTypesController;
use App\Http\Controllers\Codebook\JobTitlesController;
use Illuminate\Support\Facades\Route;

// Codebook — Šifranti
Route::middleware('permission:codebook-departments.view')->group(function () {
    Route::get('codebook/departments', [DepartmentsController::class, 'index'])->name('codebook-departments.index');
});
Route::middleware('permission:codebook-departments.create')->group(function () {
    Route::post('codebook/departments', [DepartmentsController::class, 'store'])->name('codebook-departments.store');
});
Route::middleware('permission:codebook-departments.edit')->group(function () {
    Route::put('codebook/departments/{department}', [DepartmentsController::class, 'update'])->name('codebook-departments.update');
    Route::patch('codebook/departments/{department}', [DepartmentsController::class, 'update']);
});
Route::middleware('permission:codebook-departments.delete')->group(function () {
    Route::delete('codebook/departments/{department}', [DepartmentsController::class, 'destroy'])->name('codebook-departments.destroy');
});

Route::middleware('permission:codebook-job-titles.view')->group(function () {
    Route::get('codebook/job-titles', [JobTitlesController::class, 'index'])->name('codebook-job-titles.index');
});
Route::middleware('permission:codebook-job-titles.create')->group(function () {
    Route::post('codebook/job-titles', [JobTitlesController::class, 'store'])->name('codebook-job-titles.store');
});
Route::middleware('permission:codebook-job-titles.edit')->group(function () {
    Route::put('codebook/job-titles/{jobTitle}', [JobTitlesController::class, 'update'])->name('codebook-job-titles.update');
    Route::patch('codebook/job-titles/{jobTitle}', [JobTitlesController::class, 'update']);
});
Route::middleware('permission:codebook-job-titles.delete')->group(function () {
    Route::delete('codebook/job-titles/{jobTitle}', [JobTitlesController::class, 'destroy'])->name('codebook-job-titles.destroy');
});

Route::middleware('permission:codebook-document-types.view')->group(function () {
    Route::get('codebook/document-types', [DocumentTypesController::class, 'index'])->name('codebook-document-types.index');
});
Route::middleware('permission:codebook-document-types.create')->group(function () {
    Route::post('codebook/document-types', [DocumentTypesController::class, 'store'])->name('codebook-document-types.store');
});
Route::middleware('permission:codebook-document-types.edit')->group(function () {
    Route::put('codebook/document-types/{documentType}', [DocumentTypesController::class, 'update'])->name('codebook-document-types.update');
    Route::patch('codebook/document-types/{documentType}', [DocumentTypesController::class, 'update']);
});
Route::middleware('permission:codebook-document-types.delete')->group(function () {
    Route::delete('codebook/document-types/{documentType}', [DocumentTypesController::class, 'destroy'])->name('codebook-document-types.destroy');
});
