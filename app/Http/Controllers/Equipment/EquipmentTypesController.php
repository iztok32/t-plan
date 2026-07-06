<?php

namespace App\Http\Controllers\Equipment;

use App\Http\Controllers\Controller;
use App\Models\EquipmentCategory;
use App\Models\EquipmentType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class EquipmentTypesController extends Controller
{
    public function index()
    {
        $types = EquipmentType::with('category')
            ->withCount('equipment')
            ->withTrashed()
            ->orderBy('equipment_category_id')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn($t) => [
                'id'           => $t->id,
                'category_id'  => $t->equipment_category_id,
                'category_name' => $t->category?->name,
                'name'         => $t->name,
                'description'  => $t->description,
                'sort_order'   => $t->sort_order,
                'is_active'    => $t->is_active,
                'equipment_count' => $t->equipment_count,
                'deleted_at'   => $t->deleted_at,
            ]);

        $categories = EquipmentCategory::active()
            ->orderBy('sort_order')
            ->get(['id', 'name']);

        return Inertia::render('Equipment/Types/Index', [
            'types'      => $types,
            'categories' => $categories,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());
        EquipmentType::create($validated);

        return redirect()->back()->with('success', __('Type saved successfully.'));
    }

    public function update(Request $request, EquipmentType $equipmentType)
    {
        $validated = $request->validate($this->rules($equipmentType->id));
        $equipmentType->update($validated);

        return redirect()->back()->with('success', __('Type saved successfully.'));
    }

    public function destroy(EquipmentType $equipmentType)
    {
        $equipmentType->delete();

        return redirect()->back()->with('success', __('Type deleted successfully.'));
    }

    private function rules(?int $ignoreId = null): array
    {
        return [
            'equipment_category_id' => ['required', 'exists:equipment_categories,id'],
            'name'                  => ['required', 'string', 'max:255'],
            'description'           => ['nullable', 'string'],
            'sort_order'            => ['nullable', 'integer', 'min:0'],
            'is_active'             => ['boolean'],
        ];
    }
}
