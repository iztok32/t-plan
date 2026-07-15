<?php

namespace App\Settings;

use App\Models\Setting;
use Illuminate\Support\Facades\Auth;

/**
 * Bere in shranjuje vrednosti parametrov. Definicije (privzete vrednosti, tipi, ...)
 * prihajajo iz SettingsRegistry; dejanske vrednosti so per-stranka v tabeli "settings".
 *
 * Če parameter za dan ključ še nima vrstice v bazi, se ta samodejno ustvari
 * s privzeto vrednostjo iz definicije — tako se novo dodani parametri
 * "sami" pojavijo tudi na že delujočih namestitvah.
 */
class SettingsManager
{
    protected array $cache = [];

    public function __construct(protected SettingsRegistry $registry)
    {
    }

    public function get(string $key, $default = null)
    {
        if (array_key_exists($key, $this->cache)) {
            return $this->cache[$key];
        }

        $setting = Setting::where('key', $key)->first();

        if ($setting) {
            return $this->cache[$key] = $this->decode($setting->value);
        }

        $definition = $this->registry->parameter($key);

        if ($definition) {
            $setting = $this->createFromDefinition($key, $definition);

            return $this->cache[$key] = $this->decode($setting->value);
        }

        return $this->cache[$key] = $default;
    }

    public function set(string $key, $value): void
    {
        [$group] = $this->registry->splitKey($key);

        Setting::updateOrCreate(
            ['key' => $key],
            [
                'group' => $group,
                'value' => $this->encode($value),
                'updated_by' => Auth::id(),
            ]
        );

        $this->cache[$key] = $value;
    }

    /**
     * Poskrbi, da ima vsak definiran parameter vrstico v bazi (ustvari manjkajoče s privzeto vrednostjo).
     */
    public function sync(): int
    {
        $existingKeys = Setting::pluck('key')->all();
        $created = 0;

        foreach ($this->registry->all() as $group => $definition) {
            foreach ($definition['parameters'] as $paramKey => $paramDef) {
                $key = "{$group}.{$paramKey}";

                if (in_array($key, $existingKeys, true)) {
                    continue;
                }

                $this->createFromDefinition($key, $paramDef);
                $created++;
            }
        }

        return $created;
    }

    /**
     * Vsi definirani parametri (po skupinah) skupaj z njihovo trenutno vrednostjo.
     * Kliče sync(), zato je po tem klicu baza vedno popolna.
     */
    public function allWithValues(): array
    {
        $this->sync();

        $values = Setting::pluck('value', 'key');
        $result = [];

        foreach ($this->registry->all() as $group => $definition) {
            $parameters = [];

            foreach ($definition['parameters'] as $paramKey => $paramDef) {
                $key = "{$group}.{$paramKey}";
                $raw = $values->get($key);

                $parameters[] = array_merge($paramDef, [
                    'key' => $key,
                    'param_key' => $paramKey,
                    'value' => $raw !== null ? $this->decode($raw) : ($paramDef['default'] ?? null),
                ]);
            }

            $result[$group] = [
                'group' => $group,
                'label' => $definition['label'] ?? $group,
                'description' => $definition['description'] ?? null,
                'parameters' => $parameters,
            ];
        }

        return $result;
    }

    protected function createFromDefinition(string $key, array $definition): Setting
    {
        [$group] = $this->registry->splitKey($key);

        return Setting::create([
            'group' => $group,
            'key' => $key,
            'value' => $this->encode($definition['default'] ?? null),
        ]);
    }

    protected function encode($value): string
    {
        return json_encode($value);
    }

    protected function decode(?string $value)
    {
        return $value === null ? null : json_decode($value, true);
    }
}
