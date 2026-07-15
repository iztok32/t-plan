<?php

namespace App\Http\Controllers\Core;

use App\Http\Controllers\Controller;
use App\Settings\SettingsManager;
use App\Settings\SettingsRegistry;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index(SettingsManager $settings)
    {
        return Inertia::render('Core/Settings/Index', [
            'groups' => array_values($settings->allWithValues()),
        ]);
    }

    public function update(Request $request, SettingsManager $settings, SettingsRegistry $registry, string $group)
    {
        $definition = $registry->group($group);
        abort_if(! $definition, 404);

        $rules = [];
        foreach ($definition['parameters'] as $paramKey => $paramDef) {
            $rules["values.{$paramKey}"] = match ($paramDef['type'] ?? 'string') {
                'integer' => ['nullable', 'integer'],
                'float' => ['nullable', 'numeric'],
                'boolean' => ['nullable', 'boolean'],
                'select' => ['nullable', Rule::in(array_keys($paramDef['options'] ?? []))],
                default => ['nullable', 'string'],
            };
        }

        $validated = $request->validate($rules);
        $values = $validated['values'] ?? [];

        foreach ($definition['parameters'] as $paramKey => $paramDef) {
            if (! array_key_exists($paramKey, $values)) {
                continue;
            }

            $settings->set("{$group}.{$paramKey}", $this->castValue($values[$paramKey], $paramDef));
        }

        return redirect()->back()->with('success', __('Nastavitve so bile shranjene.'));
    }

    private function castValue($value, array $paramDef)
    {
        return match ($paramDef['type'] ?? 'string') {
            'integer' => (int) $value,
            'float' => (float) $value,
            'boolean' => (bool) $value,
            default => $value,
        };
    }
}
