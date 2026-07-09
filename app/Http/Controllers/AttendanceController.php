<?php

namespace App\Http\Controllers;

use App\Models\AttendanceDay;
use App\Models\AttendanceDayInterval;
use App\Models\AttendanceIntervalType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AttendanceController extends Controller
{
    public function status(Request $request)
    {
        $employee = $request->user()->employee;

        if (! $employee) {
            return response()->json(['is_employee' => false]);
        }

        $primary = $this->openPrimaryInterval($employee->id);
        $dependent = $primary ? $this->openDependentInterval($primary->id) : null;

        $availableTypes = $primary
            ? AttendanceIntervalType::active()->where('depends_on_id', $primary->attendance_interval_type_id)->orderBy('name')->get(['id', 'name'])
            : AttendanceIntervalType::active()->primary()->orderBy('name')->get(['id', 'name']);

        return response()->json([
            'is_employee' => true,
            'clocked_in' => (bool) $primary,
            'primary' => $primary ? $this->intervalPayload($primary) : null,
            'dependent' => $dependent ? $this->intervalPayload($dependent) : null,
            'available_types' => $availableTypes,
        ]);
    }

    public function clockIn(Request $request)
    {
        $employee = $request->user()->employee;
        abort_unless($employee, 403);

        $validated = $request->validate([
            'attendance_interval_type_id' => ['required', Rule::exists('attendance_interval_types', 'id')->where('is_active', true)],
        ]);

        $type = AttendanceIntervalType::findOrFail($validated['attendance_interval_type_id']);
        $primary = $this->openPrimaryInterval($employee->id);

        if ($type->is_primary) {
            if ($primary) {
                return response()->json(['message' => 'Že prijavljeni ste na glavni interval.'], 422);
            }
        } else {
            if (! $primary) {
                return response()->json(['message' => 'Za prijavo na ta tip morate biti najprej prijavljeni na glavni interval.'], 422);
            }
            if ((int) $primary->attendance_interval_type_id !== (int) $type->depends_on_id) {
                return response()->json(['message' => 'Ta tip intervala ni odvisen od trenutno odprtega glavnega intervala.'], 422);
            }
            if ($this->openDependentInterval($primary->id)) {
                return response()->json(['message' => 'Že prijavljeni ste na odvisen interval.'], 422);
            }
        }

        $now = now();

        $attendanceDay = AttendanceDay::firstOrCreate([
            'employee_id' => $employee->id,
            'date' => $now->toDateString(),
        ]);

        $interval = AttendanceDayInterval::create([
            'attendance_day_id' => $attendanceDay->id,
            'attendance_interval_type_id' => $type->id,
            'parent_interval_id' => $type->is_primary ? null : $primary->id,
            'check_in' => $now,
            'check_in_actual' => $now,
        ]);

        return response()->json([
            'clocked_in' => true,
            'interval' => $this->intervalPayload($interval),
        ]);
    }

    public function clockOut(Request $request)
    {
        $employee = $request->user()->employee;
        abort_unless($employee, 403);

        $primary = $this->openPrimaryInterval($employee->id);

        if (! $primary) {
            return response()->json(['message' => 'Trenutno niste prijavljeni na delo.'], 422);
        }

        $dependent = $this->openDependentInterval($primary->id);
        $interval = $dependent ?? $primary;

        $now = now();

        $interval->update([
            'check_out' => $now,
            'check_out_actual' => $now,
        ]);

        return response()->json([
            'clocked_in' => ! is_null($dependent),
        ]);
    }

    protected function openPrimaryInterval(int $employeeId): ?AttendanceDayInterval
    {
        return AttendanceDayInterval::whereHas('attendanceDay', function ($query) use ($employeeId) {
                $query->where('employee_id', $employeeId);
            })
            ->whereHas('type', function ($query) {
                $query->where('is_primary', true);
            })
            ->open()
            ->latest('check_in')
            ->first();
    }

    protected function openDependentInterval(int $parentIntervalId): ?AttendanceDayInterval
    {
        return AttendanceDayInterval::where('parent_interval_id', $parentIntervalId)
            ->open()
            ->latest('check_in')
            ->first();
    }

    protected function intervalPayload(AttendanceDayInterval $interval): array
    {
        return [
            'id' => $interval->id,
            'type_id' => $interval->attendance_interval_type_id,
            'type_name' => $interval->type->name,
            'since' => $interval->check_in,
        ];
    }
}
