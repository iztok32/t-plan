<?php

namespace App\Http\Controllers\Attendance;

use App\Http\Controllers\Controller;
use App\Models\AttendanceDay;
use App\Models\Employee;
use App\Models\Holiday;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;

class MonthlyOverviewController extends Controller
{
    private const HOLIDAY_COUNTRY_CODE = 'SI';

    public function index(Request $request)
    {
        $validated = $request->validate([
            'month' => ['nullable', 'integer', 'between:1,12'],
            'year' => ['nullable', 'integer', 'between:2000,2100'],
            'employee_ids' => ['nullable', 'array'],
            'employee_ids.*' => ['integer', 'exists:employees,id'],
        ]);

        $month = (int) ($validated['month'] ?? now()->month);
        $year = (int) ($validated['year'] ?? now()->year);
        $employeeIds = array_map('intval', $validated['employee_ids'] ?? []);

        $start = Carbon::create($year, $month, 1)->startOfMonth();
        $end = $start->copy()->endOfMonth();

        $employeesQuery = Employee::active()->orderBy('first_name')->orderBy('last_name');
        if (! empty($employeeIds)) {
            $employeesQuery->whereIn('id', $employeeIds);
        }
        $employees = $employeesQuery->get();

        $days = AttendanceDay::whereIn('employee_id', $employees->pluck('id'))
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->with(['intervals' => function ($query) {
                $query->whereHas('type', fn ($typeQuery) => $typeQuery->where('is_primary', true));
            }])
            ->get()
            ->groupBy('employee_id');

        $now = now();

        $summary = $employees->map(function ($employee) use ($days, $now) {
            $employeeDays = $days->get($employee->id, collect());
            $totalSeconds = 0;
            $daysWorked = 0;

            foreach ($employeeDays as $day) {
                if ($day->intervals->isEmpty()) {
                    continue;
                }

                $daysWorked++;

                foreach ($day->intervals as $interval) {
                    $totalSeconds += $interval->check_in->diffInSeconds($interval->check_out ?? $now);
                }
            }

            $totalHours = round($totalSeconds / 3600, 2);

            return [
                'employee_id' => $employee->id,
                'employee_name' => $employee->full_name,
                'days_worked' => $daysWorked,
                'total_hours' => $totalHours,
                'average_hours_per_day' => $daysWorked > 0 ? round($totalHours / $daysWorked, 2) : 0,
            ];
        })->values();

        return Inertia::render('Attendance/MonthlyOverview/Index', [
            'summary' => $summary,
            'employees' => Employee::active()->orderBy('first_name')->orderBy('last_name')
                ->get(['id', 'first_name', 'last_name'])
                ->map(fn ($e) => ['id' => $e->id, 'full_name' => $e->full_name]),
            'filters' => [
                'year' => $year,
                'month' => $month,
                'employee_ids' => $employeeIds,
            ],
        ]);
    }

    public function show(Request $request, Employee $employee)
    {
        $validated = $request->validate([
            'month' => ['nullable', 'integer', 'between:1,12'],
            'year' => ['nullable', 'integer', 'between:2000,2100'],
        ]);

        $month = (int) ($validated['month'] ?? now()->month);
        $year = (int) ($validated['year'] ?? now()->year);

        $start = Carbon::create($year, $month, 1)->startOfMonth();
        $end = $start->copy()->endOfMonth();

        $attendanceDays = AttendanceDay::where('employee_id', $employee->id)
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->with('intervals.type')
            ->get()
            ->keyBy(fn ($day) => $day->date->toDateString());

        $holidays = Holiday::country(self::HOLIDAY_COUNTRY_CODE)
            ->workFree()
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->get()
            ->keyBy(fn ($holiday) => $holiday->date->toDateString());

        $now = now();
        $days = [];

        for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
            $attendanceDay = $attendanceDays->get($date->toDateString());
            $holiday = $holidays->get($date->toDateString());
            $intervals = [];
            $totalSeconds = 0;

            if ($attendanceDay) {
                foreach ($attendanceDay->intervals->sortBy('check_in') as $interval) {
                    $seconds = $interval->check_in->diffInSeconds($interval->check_out ?? $now);

                    if ($interval->type->is_primary) {
                        $totalSeconds += $seconds;
                    }

                    $intervals[] = [
                        'id' => $interval->id,
                        'type_name' => $interval->type->name,
                        'is_primary' => $interval->type->is_primary,
                        'check_in' => $interval->check_in,
                        'check_out' => $interval->check_out,
                    ];
                }
            }

            $days[] = [
                'date' => $date->toDateString(),
                'day_of_week' => $date->isoWeekday(),
                'is_weekend' => $date->isWeekend(),
                'total_hours' => round($totalSeconds / 3600, 2),
                'intervals' => $intervals,
                'is_holiday' => (bool) $holiday,
                'holiday_name' => $holiday?->title,
            ];
        }

        $daysWorked = count(array_filter($days, fn ($day) => count($day['intervals']) > 0));
        $totalHours = round(array_sum(array_column($days, 'total_hours')), 2);

        return Inertia::render('Attendance/MonthlyOverview/Show', [
            'employee' => [
                'id' => $employee->id,
                'full_name' => $employee->full_name,
            ],
            'days' => $days,
            'summary' => [
                'days_worked' => $daysWorked,
                'total_hours' => $totalHours,
                'average_hours_per_day' => $daysWorked > 0 ? round($totalHours / $daysWorked, 2) : 0,
            ],
            'filters' => [
                'year' => $year,
                'month' => $month,
            ],
        ]);
    }
}
