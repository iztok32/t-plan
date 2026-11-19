<?php

use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\Core\ArticlesController;
use App\Http\Controllers\Core\AuditLogController;
use App\Http\Controllers\Core\ModulesListController;
use App\Http\Controllers\Core\NavigationItemController;
use App\Http\Controllers\Core\NotificationController;
use App\Http\Controllers\Core\PermissionsController;
use App\Http\Controllers\Core\RolesGroupController;
use App\Http\Controllers\Core\RolesPermissionsController;
use App\Http\Controllers\Core\UsersController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Employee\EmployeeCardController;
use App\Http\Controllers\Employee\EmployeeFileController;
use App\Http\Controllers\Employee\EmployeeListController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\UserConfigController;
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

Route::get('/dashboard', DashboardController::class)->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::resource('navigation', NavigationItemController::class)->except(['create', 'edit', 'show']);
    Route::post('navigation/reorder', [NavigationItemController::class, 'reorder'])->name('navigation.reorder');
    Route::post('navigation/config', [NavigationItemController::class, 'updateConfig'])->name('navigation.updateConfig');
    Route::post('navigation/add-block', [NavigationItemController::class, 'addBlock'])->name('navigation.addBlock');
    Route::delete('navigation/delete-block/{type}', [NavigationItemController::class, 'deleteBlock'])->name('navigation.deleteBlock');

    // RolesGroup routes with permission middleware
    Route::middleware('permission:roles-group.view')->group(function () {
        Route::get('roles-group', [RolesGroupController::class, 'index'])->name('roles-group.index');
        Route::get('roles-group/{role}/available-roles', [RolesGroupController::class, 'getAvailableRoles'])->name('roles-group.available-roles');
    });
    Route::middleware('permission:roles-group.create')->group(function () {
        Route::post('roles-group', [RolesGroupController::class, 'store'])->name('roles-group.store');
    });
    Route::middleware('permission:roles-group.edit')->group(function () {
        Route::put('roles-group/{roles_group}', [RolesGroupController::class, 'update'])->name('roles-group.update');
        Route::patch('roles-group/{roles_group}', [RolesGroupController::class, 'update']);
        Route::post('roles-group/grant-visibility', [RolesGroupController::class, 'grantVisibility'])->name('roles-group.grant-visibility');
        Route::post('roles-group/revoke-visibility', [RolesGroupController::class, 'revokeVisibility'])->name('roles-group.revoke-visibility');
        Route::post('roles-group/reorder', [RolesGroupController::class, 'reorder'])->name('roles-group.reorder');
    });
    Route::middleware('permission:roles-group.delete')->group(function () {
        Route::delete('roles-group/{roles_group}', [RolesGroupController::class, 'destroy'])->name('roles-group.destroy');
    });

    Route::resource('modules-list', ModulesListController::class)->except(['create', 'edit', 'show']);

    Route::resource('permissions', PermissionsController::class)->except(['create', 'edit', 'show']);
    Route::post('permissions/toggle-standard', [PermissionsController::class, 'toggleStandard'])->name('permissions.toggleStandard');
    Route::delete('permissions/delete-standard', [PermissionsController::class, 'deleteStandard'])->name('permissions.deleteStandard');

    Route::get('roles-permissions', [RolesPermissionsController::class, 'index'])->name('roles-permissions.index');
    Route::post('roles-permissions/toggle', [RolesPermissionsController::class, 'togglePermission'])->name('roles-permissions.toggle');
    Route::post('roles-permissions/toggle-navigation', [RolesPermissionsController::class, 'toggleNavigationVisibility'])->name('roles-permissions.toggle-navigation');

    // Users routes with permission middleware
    Route::middleware('permission:users.view')->group(function () {
        Route::get('users', [UsersController::class, 'index'])->name('users.index');
    });
    Route::middleware('permission:users.create')->group(function () {
        Route::post('users', [UsersController::class, 'store'])->name('users.store');
    });
    Route::middleware('permission:users.edit')->group(function () {
        Route::put('users/{user}', [UsersController::class, 'update'])->name('users.update');
        Route::patch('users/{user}', [UsersController::class, 'update']);
        Route::post('users/send-password-reset', [UsersController::class, 'sendPasswordResetLink'])->name('users.send-password-reset');
    });
    Route::middleware('permission:users.delete')->group(function () {
        Route::delete('users/{user}', [UsersController::class, 'destroy'])->name('users.destroy');
    });

    Route::get('audit-log', [AuditLogController::class, 'index'])->name('audit-log.index');
    Route::get('audit-log/{audit}', [AuditLogController::class, 'show'])->name('audit-log.show');

    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('notifications/inbox', [NotificationController::class, 'inbox'])->name('notifications.inbox');
    Route::post('notifications/portal', [NotificationController::class, 'sendPortalNotification'])->name('notifications.send-portal');
    Route::post('notifications/email', [NotificationController::class, 'sendEmail'])->name('notifications.send-email');
    Route::post('notifications/sms', [NotificationController::class, 'sendSms'])->name('notifications.send-sms');
    Route::post('notifications/mark-all-read', [NotificationController::class, 'markAllRead'])->name('notifications.mark-all-read');
    Route::post('notifications/{notification}/read', [NotificationController::class, 'markAsRead'])->name('notifications.mark-read');

    // Articles routes with permission middleware
    Route::middleware('permission:articles.view')->group(function () {
        Route::get('articles', [ArticlesController::class, 'index'])->name('articles.index');
    });
    Route::middleware('permission:articles.create')->group(function () {
        Route::post('articles', [ArticlesController::class, 'store'])->name('articles.store');
    });
    Route::middleware('permission:articles.edit')->group(function () {
        Route::put('articles/{article}', [ArticlesController::class, 'update'])->name('articles.update');
        Route::patch('articles/{article}', [ArticlesController::class, 'update']);
        Route::post('articles/{article}/media', [ArticlesController::class, 'uploadMedia'])->name('articles.media.upload');
        Route::delete('articles/{article}/media/{mediaId}', [ArticlesController::class, 'deleteMedia'])->name('articles.media.delete');
    });
    Route::middleware('permission:articles.delete')->group(function () {
        Route::delete('articles/{article}', [ArticlesController::class, 'destroy'])->name('articles.destroy');
    });

    Route::get('user/config', [UserConfigController::class, 'show'])->name('user.config.show');
    Route::post('user/config', [UserConfigController::class, 'update'])->name('user.config.update');
    Route::post('user/config/batch', [UserConfigController::class, 'updateBatch'])->name('user.config.batch');

    Route::get('attendance/status', [AttendanceController::class, 'status'])->name('attendance.status');
    Route::post('attendance/clock-in', [AttendanceController::class, 'clockIn'])->name('attendance.clock-in');
    Route::post('attendance/clock-out', [AttendanceController::class, 'clockOut'])->name('attendance.clock-out');

    // Employee module
    Route::middleware('permission:employee-list.view')->group(function () {
        Route::get('employee-list', [EmployeeListController::class, 'index'])->name('employee-list.index');
        Route::get('employee-list/{employee}', [EmployeeCardController::class, 'show'])->name('employee-list.show');
        // Dovoljenja za posamezne sklope kartice preverja SaveEmployeeCardRequest.
        Route::put('employee-list/{employee}', [EmployeeCardController::class, 'update'])->name('employee-list.update');
        Route::get('employee-list/{employee}/files/{media}', [EmployeeFileController::class, 'show'])->name('employee-list.files.show');
    });
    Route::middleware('permission:employee-list.create')->group(function () {
        Route::post('employee-list', [EmployeeListController::class, 'store'])->name('employee-list.store');
    });
    Route::middleware('permission:employee-list.delete')->group(function () {
        Route::delete('employee-list/{employee}', [EmployeeListController::class, 'destroy'])->name('employee-list.destroy');
    });
});

require __DIR__.'/auth.php';
require __DIR__.'/codebook.php';
require __DIR__.'/job-planning.php';
require __DIR__.'/equipment.php';
require __DIR__.'/attendance.php';
require __DIR__.'/planning.php';
require __DIR__.'/settings.php';

Route::post('/locale', LocaleController::class)->name('locale.update');
