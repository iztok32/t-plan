<?php

use Illuminate\Support\Facades\Route;

// Equipment — Oprema: Vozila in stroji
Route::middleware('permission:equipment-vehicles.view')->group(function () {
    Route::get('equipment/vehicles', [\App\Http\Controllers\Equipment\VehiclesController::class, 'index'])->name('equipment-vehicles.index');
});
Route::middleware('permission:equipment-vehicles.create')->group(function () {
    Route::post('equipment/vehicles', [\App\Http\Controllers\Equipment\VehiclesController::class, 'store'])->name('equipment-vehicles.store');
});
Route::middleware('permission:equipment-vehicles.edit')->group(function () {
    Route::put('equipment/vehicles/{vehicle}', [\App\Http\Controllers\Equipment\VehiclesController::class, 'update'])->name('equipment-vehicles.update');
    Route::patch('equipment/vehicles/{vehicle}', [\App\Http\Controllers\Equipment\VehiclesController::class, 'update']);
});
Route::middleware('permission:equipment-vehicles.delete')->group(function () {
    Route::delete('equipment/vehicles/{vehicle}', [\App\Http\Controllers\Equipment\VehiclesController::class, 'destroy'])->name('equipment-vehicles.destroy');
});

// Equipment — Tipi opreme
Route::middleware('permission:equipment-types.view')->group(function () {
    Route::get('equipment/types', [\App\Http\Controllers\Equipment\EquipmentTypesController::class, 'index'])->name('equipment-types.index');
});
Route::middleware('permission:equipment-types.create')->group(function () {
    Route::post('equipment/types', [\App\Http\Controllers\Equipment\EquipmentTypesController::class, 'store'])->name('equipment-types.store');
});
Route::middleware('permission:equipment-types.edit')->group(function () {
    Route::put('equipment/types/{equipmentType}', [\App\Http\Controllers\Equipment\EquipmentTypesController::class, 'update'])->name('equipment-types.update');
    Route::patch('equipment/types/{equipmentType}', [\App\Http\Controllers\Equipment\EquipmentTypesController::class, 'update']);
});
Route::middleware('permission:equipment-types.delete')->group(function () {
    Route::delete('equipment/types/{equipmentType}', [\App\Http\Controllers\Equipment\EquipmentTypesController::class, 'destroy'])->name('equipment-types.destroy');
});
