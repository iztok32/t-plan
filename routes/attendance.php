<?php

use Illuminate\Support\Facades\Route;

// Attendance — Tipi intervalov
Route::middleware('permission:attendance-interval-types.view')->group(function () {
    Route::get('attendance/interval-types', [\App\Http\Controllers\Attendance\IntervalTypesController::class, 'index'])->name('attendance-interval-types.index');
});
Route::middleware('permission:attendance-interval-types.create')->group(function () {
    Route::post('attendance/interval-types', [\App\Http\Controllers\Attendance\IntervalTypesController::class, 'store'])->name('attendance-interval-types.store');
});
Route::middleware('permission:attendance-interval-types.edit')->group(function () {
    Route::put('attendance/interval-types/{intervalType}', [\App\Http\Controllers\Attendance\IntervalTypesController::class, 'update'])->name('attendance-interval-types.update');
    Route::patch('attendance/interval-types/{intervalType}', [\App\Http\Controllers\Attendance\IntervalTypesController::class, 'update']);
});
Route::middleware('permission:attendance-interval-types.delete')->group(function () {
    Route::delete('attendance/interval-types/{intervalType}', [\App\Http\Controllers\Attendance\IntervalTypesController::class, 'destroy'])->name('attendance-interval-types.destroy');
});

// Attendance — Mesečna evidenca
Route::middleware('permission:attendance-monthly-overview.view')->group(function () {
    Route::get('attendance/monthly-overview', [\App\Http\Controllers\Attendance\MonthlyOverviewController::class, 'index'])->name('attendance-monthly-overview.index');
    Route::get('attendance/monthly-overview/{employee}', [\App\Http\Controllers\Attendance\MonthlyOverviewController::class, 'show'])->name('attendance-monthly-overview.show');
});
