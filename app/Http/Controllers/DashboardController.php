<?php

namespace App\Http\Controllers;

use App\Services\EmployeeExpiryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, EmployeeExpiryService $expiry): Response
    {
        $canSeeEmployees = $request->user()->hasPermission('employee-list.view');

        return Inertia::render('Dashboard', [
            'expiries' => $canSeeEmployees ? $expiry->items($request->user())->take(20)->values() : null,
            'expiryWarningDays' => $expiry->warningDays(),
        ]);
    }
}
