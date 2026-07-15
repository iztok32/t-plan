<?php

use Illuminate\Support\Facades\Route;

// Nastavitve — Parametri aplikacije
Route::middleware('permission:settings-parameters.view')->group(function () {
    Route::get('settings/parameters', [\App\Http\Controllers\Core\SettingsController::class, 'index'])->name('settings-parameters.index');
});
Route::middleware('permission:settings-parameters.edit')->group(function () {
    Route::put('settings/parameters/{group}', [\App\Http\Controllers\Core\SettingsController::class, 'update'])->name('settings-parameters.update');
});
