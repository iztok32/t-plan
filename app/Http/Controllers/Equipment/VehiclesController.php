<?php

namespace App\Http\Controllers\Equipment;

use App\Http\Controllers\Controller;
use App\Models\Equipment;
use App\Models\EquipmentCategory;
use App\Models\EquipmentType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class VehiclesController extends Controller
{
    private const CATEGORY_SLUG = 'vehicles_machines';

    public function index()
    {
        $category = EquipmentCategory::where('slug', self::CATEGORY_SLUG)->firstOrFail();

        $items = Equipment::with(['type'])
            ->where('equipment_category_id', $category->id)
            ->orderBy('name')
            ->get()
            ->map(fn($e) => $this->mapItem($e));

        $types = EquipmentType::active()
            ->where('equipment_category_id', $category->id)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Equipment/Vehicles/Index', [
            'items'      => $items,
            'types'      => $types,
            'categoryId' => $category->id,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());
        $validated['created_by'] = auth()->id();

        Equipment::create($validated);

        return redirect()->back()->with('success', __('Equipment saved successfully.'));
    }

    public function update(Request $request, Equipment $vehicle)
    {
        $validated = $request->validate($this->rules());
        $vehicle->update($validated);

        return redirect()->back()->with('success', __('Equipment saved successfully.'));
    }

    public function destroy(Equipment $vehicle)
    {
        $vehicle->delete();

        return redirect()->back()->with('success', __('Equipment deleted successfully.'));
    }

    private function rules(): array
    {
        return [
            'equipment_category_id' => ['required', 'exists:equipment_categories,id'],
            'equipment_type_id'     => ['nullable', 'exists:equipment_types,id'],
            'name'                  => ['required', 'string', 'max:255'],
            'registration_number'   => ['nullable', 'string', 'max:20'],
            'serial_number'         => ['nullable', 'string', 'max:100'],
            'manufacturer'          => ['nullable', 'string', 'max:100'],
            'model'                 => ['nullable', 'string', 'max:100'],
            'year_of_manufacture'   => ['nullable', 'integer', 'min:1900', 'max:' . (date('Y') + 1)],
            'first_registration_date' => ['nullable', 'date'],
            'purchase_date'         => ['nullable', 'date'],
            'purchase_price'        => ['nullable', 'numeric', 'min:0'],
            'status'                => ['required', Rule::in(['active', 'inactive', 'in_repair', 'decommissioned'])],
            'notes'                 => ['nullable', 'string'],
            'is_active'             => ['boolean'],
        ];
    }

    private function mapItem(Equipment $e): array
    {
        return [
            'id'                     => $e->id,
            'equipment_category_id'  => $e->equipment_category_id,
            'equipment_type_id'      => $e->equipment_type_id,
            'type_name'              => $e->type?->name,
            'name'                   => $e->name,
            'registration_number'    => $e->registration_number,
            'serial_number'          => $e->serial_number,
            'manufacturer'           => $e->manufacturer,
            'model'                  => $e->model,
            'year_of_manufacture'    => $e->year_of_manufacture,
            'first_registration_date' => $e->first_registration_date?->format('Y-m-d'),
            'purchase_date'          => $e->purchase_date?->format('Y-m-d'),
            'purchase_price'         => $e->purchase_price,
            'status'                 => $e->status,
            'notes'                  => $e->notes,
            'is_active'              => $e->is_active,
            'created_at'             => $e->created_at,
            'deleted_at'             => $e->deleted_at,
        ];
    }
}
