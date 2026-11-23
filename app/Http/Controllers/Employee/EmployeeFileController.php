<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\EmployeeDocument;
use App\Models\EmployeeForeignAssignment;
use App\Models\EmployeeQualification;
use App\Models\EmployeeWorkPermit;
use Illuminate\Http\Request;
use Spatie\MediaLibrary\MediaCollections\Models\Media;
use Symfony\Component\HttpFoundation\Response;

/**
 * Vrne prilogo zaposlenega z zasebnega diska. Priloga mora pripadati zapisu
 * izbranega zaposlenega, uporabnik pa mora imeti dovoljenje za ogled sklopa.
 */
class EmployeeFileController extends Controller
{
    /** Model priloge => dovoljenje za ogled. */
    private const PERMISSIONS = [
        EmployeeQualification::class => 'employee-list.view',
        EmployeeDocument::class => 'employee-documents.view',
        EmployeeWorkPermit::class => 'employee-permits.view',
        EmployeeForeignAssignment::class => 'employee-permits.view',
    ];

    public function show(Request $request, Employee $employee, Media $media): Response
    {
        $permission = self::PERMISSIONS[$media->model_type] ?? null;
        abort_if($permission === null, 404);

        $owner = $media->model_type::withTrashed()->find($media->model_id);
        abort_if(! $owner || $owner->employee_id !== $employee->id, 404);
        abort_unless($request->user()->hasPermission($permission), 403);

        return $media->toInlineResponse($request);
    }
}
