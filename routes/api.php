<?php

use App\Http\Controllers\Api\Mobile\AuthController;
use Illuminate\Support\Facades\Route;

/*
| Mobilni API (aplikacija t-plan-expo). Prefiks: /api/mobile
| Avtentikacija z Sanctum žetoni (Authorization: Bearer <token>).
*/

Route::prefix('mobile')->name('api.mobile.')->group(function () {
    Route::get('info', [AuthController::class, 'info'])->name('info');

    Route::post('login', [AuthController::class, 'login'])
        ->middleware('throttle:10,1')
        ->name('login');

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('me', [AuthController::class, 'me'])->name('me');
        Route::post('logout', [AuthController::class, 'logout'])->name('logout');
    });
});
