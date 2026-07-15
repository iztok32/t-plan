<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::resource('navigation', \App\Http\Controllers\Core\NavigationItemController::class)->except(['create', 'edit', 'show']);
    Route::post('navigation/reorder', [\App\Http\Controllers\Core\NavigationItemController::class, 'reorder'])->name('navigation.reorder');
    Route::post('navigation/config', [\App\Http\Controllers\Core\NavigationItemController::class, 'updateConfig'])->name('navigation.updateConfig');
    Route::post('navigation/add-block', [\App\Http\Controllers\Core\NavigationItemController::class, 'addBlock'])->name('navigation.addBlock');
    Route::delete('navigation/delete-block/{type}', [\App\Http\Controllers\Core\NavigationItemController::class, 'deleteBlock'])->name('navigation.deleteBlock');

    // RolesGroup routes with permission middleware
    Route::middleware('permission:roles-group.view')->group(function () {
        Route::get('roles-group', [\App\Http\Controllers\Core\RolesGroupController::class, 'index'])->name('roles-group.index');
        Route::get('roles-group/{role}/available-roles', [\App\Http\Controllers\Core\RolesGroupController::class, 'getAvailableRoles'])->name('roles-group.available-roles');
    });
    Route::middleware('permission:roles-group.create')->group(function () {
        Route::post('roles-group', [\App\Http\Controllers\Core\RolesGroupController::class, 'store'])->name('roles-group.store');
    });
    Route::middleware('permission:roles-group.edit')->group(function () {
        Route::put('roles-group/{roles_group}', [\App\Http\Controllers\Core\RolesGroupController::class, 'update'])->name('roles-group.update');
        Route::patch('roles-group/{roles_group}', [\App\Http\Controllers\Core\RolesGroupController::class, 'update']);
        Route::post('roles-group/grant-visibility', [\App\Http\Controllers\Core\RolesGroupController::class, 'grantVisibility'])->name('roles-group.grant-visibility');
        Route::post('roles-group/revoke-visibility', [\App\Http\Controllers\Core\RolesGroupController::class, 'revokeVisibility'])->name('roles-group.revoke-visibility');
        Route::post('roles-group/reorder', [\App\Http\Controllers\Core\RolesGroupController::class, 'reorder'])->name('roles-group.reorder');
    });
    Route::middleware('permission:roles-group.delete')->group(function () {
        Route::delete('roles-group/{roles_group}', [\App\Http\Controllers\Core\RolesGroupController::class, 'destroy'])->name('roles-group.destroy');
    });

    Route::resource('modules-list', \App\Http\Controllers\Core\ModulesListController::class)->except(['create', 'edit', 'show']);

    Route::resource('permissions', \App\Http\Controllers\Core\PermissionsController::class)->except(['create', 'edit', 'show']);
    Route::post('permissions/toggle-standard', [\App\Http\Controllers\Core\PermissionsController::class, 'toggleStandard'])->name('permissions.toggleStandard');
    Route::delete('permissions/delete-standard', [\App\Http\Controllers\Core\PermissionsController::class, 'deleteStandard'])->name('permissions.deleteStandard');

    Route::get('roles-permissions', [\App\Http\Controllers\Core\RolesPermissionsController::class, 'index'])->name('roles-permissions.index');
    Route::post('roles-permissions/toggle', [\App\Http\Controllers\Core\RolesPermissionsController::class, 'togglePermission'])->name('roles-permissions.toggle');
    Route::post('roles-permissions/toggle-navigation', [\App\Http\Controllers\Core\RolesPermissionsController::class, 'toggleNavigationVisibility'])->name('roles-permissions.toggle-navigation');

    // Users routes with permission middleware
    Route::middleware('permission:users.view')->group(function () {
        Route::get('users', [\App\Http\Controllers\Core\UsersController::class, 'index'])->name('users.index');
    });
    Route::middleware('permission:users.create')->group(function () {
        Route::post('users', [\App\Http\Controllers\Core\UsersController::class, 'store'])->name('users.store');
    });
    Route::middleware('permission:users.edit')->group(function () {
        Route::put('users/{user}', [\App\Http\Controllers\Core\UsersController::class, 'update'])->name('users.update');
        Route::patch('users/{user}', [\App\Http\Controllers\Core\UsersController::class, 'update']);
        Route::post('users/send-password-reset', [\App\Http\Controllers\Core\UsersController::class, 'sendPasswordResetLink'])->name('users.send-password-reset');
    });
    Route::middleware('permission:users.delete')->group(function () {
        Route::delete('users/{user}', [\App\Http\Controllers\Core\UsersController::class, 'destroy'])->name('users.destroy');
    });

    Route::get('audit-log', [\App\Http\Controllers\Core\AuditLogController::class, 'index'])->name('audit-log.index');
    Route::get('audit-log/{audit}', [\App\Http\Controllers\Core\AuditLogController::class, 'show'])->name('audit-log.show');

    Route::get('notifications', [\App\Http\Controllers\Core\NotificationController::class, 'index'])->name('notifications.index');
    Route::get('notifications/inbox', [\App\Http\Controllers\Core\NotificationController::class, 'inbox'])->name('notifications.inbox');
    Route::post('notifications/portal', [\App\Http\Controllers\Core\NotificationController::class, 'sendPortalNotification'])->name('notifications.send-portal');
    Route::post('notifications/email', [\App\Http\Controllers\Core\NotificationController::class, 'sendEmail'])->name('notifications.send-email');
    Route::post('notifications/sms', [\App\Http\Controllers\Core\NotificationController::class, 'sendSms'])->name('notifications.send-sms');
    Route::post('notifications/mark-all-read', [\App\Http\Controllers\Core\NotificationController::class, 'markAllRead'])->name('notifications.mark-all-read');
    Route::post('notifications/{notification}/read', [\App\Http\Controllers\Core\NotificationController::class, 'markAsRead'])->name('notifications.mark-read');

    // Articles routes with permission middleware
    Route::middleware('permission:articles.view')->group(function () {
        Route::get('articles', [\App\Http\Controllers\Core\ArticlesController::class, 'index'])->name('articles.index');
    });
    Route::middleware('permission:articles.create')->group(function () {
        Route::post('articles', [\App\Http\Controllers\Core\ArticlesController::class, 'store'])->name('articles.store');
    });
    Route::middleware('permission:articles.edit')->group(function () {
        Route::put('articles/{article}', [\App\Http\Controllers\Core\ArticlesController::class, 'update'])->name('articles.update');
        Route::patch('articles/{article}', [\App\Http\Controllers\Core\ArticlesController::class, 'update']);
        Route::post('articles/{article}/media', [\App\Http\Controllers\Core\ArticlesController::class, 'uploadMedia'])->name('articles.media.upload');
        Route::delete('articles/{article}/media/{mediaId}', [\App\Http\Controllers\Core\ArticlesController::class, 'deleteMedia'])->name('articles.media.delete');
    });
    Route::middleware('permission:articles.delete')->group(function () {
        Route::delete('articles/{article}', [\App\Http\Controllers\Core\ArticlesController::class, 'destroy'])->name('articles.destroy');
    });

    Route::get('user/config', [\App\Http\Controllers\UserConfigController::class, 'show'])->name('user.config.show');
    Route::post('user/config', [\App\Http\Controllers\UserConfigController::class, 'update'])->name('user.config.update');
    Route::post('user/config/batch', [\App\Http\Controllers\UserConfigController::class, 'updateBatch'])->name('user.config.batch');

    Route::get('attendance/status', [\App\Http\Controllers\AttendanceController::class, 'status'])->name('attendance.status');
    Route::post('attendance/clock-in', [\App\Http\Controllers\AttendanceController::class, 'clockIn'])->name('attendance.clock-in');
    Route::post('attendance/clock-out', [\App\Http\Controllers\AttendanceController::class, 'clockOut'])->name('attendance.clock-out');

    // Employee module
    Route::middleware('permission:employee-list.view')->group(function () {
        Route::get('employee-list', [\App\Http\Controllers\Employee\EmployeeListController::class, 'index'])->name('employee-list.index');
    });
    Route::middleware('permission:employee-list.create')->group(function () {
        Route::post('employee-list', [\App\Http\Controllers\Employee\EmployeeListController::class, 'store'])->name('employee-list.store');
    });
    Route::middleware('permission:employee-list.edit')->group(function () {
        Route::put('employee-list/{employee}', [\App\Http\Controllers\Employee\EmployeeListController::class, 'update'])->name('employee-list.update');
        Route::patch('employee-list/{employee}', [\App\Http\Controllers\Employee\EmployeeListController::class, 'update']);
    });
    Route::middleware('permission:employee-list.delete')->group(function () {
        Route::delete('employee-list/{employee}', [\App\Http\Controllers\Employee\EmployeeListController::class, 'destroy'])->name('employee-list.destroy');
    });
});

require __DIR__.'/auth.php';
require __DIR__.'/codebook.php';
require __DIR__.'/job-planning.php';
require __DIR__.'/equipment.php';
require __DIR__.'/attendance.php';
require __DIR__.'/planning.php';
require __DIR__.'/settings.php';

Route::post('/locale', \App\Http\Controllers\LocaleController::class)->name('locale.update');
