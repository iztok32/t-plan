<?php

namespace App\Settings;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

/**
 * Nalaga definicije parametrov iz app/Settings/Definitions/*.php.
 * Vsaka datoteka predstavlja eno skupino parametrov (ime datoteke = ključ skupine).
 */
class SettingsRegistry
{
    protected ?array $definitions = null;

    public function all(): array
    {
        if ($this->definitions === null) {
            $this->definitions = $this->load();
        }

        return $this->definitions;
    }

    public function group(string $group): ?array
    {
        return $this->all()[$group] ?? null;
    }

    /**
     * Definicija parametra glede na poln ključ oblike "skupina.parameter".
     */
    public function parameter(string $key): ?array
    {
        [$group, $paramKey] = $this->splitKey($key);

        return $this->all()[$group]['parameters'][$paramKey] ?? null;
    }

    public function splitKey(string $key): array
    {
        $parts = explode('.', $key, 2);

        return [$parts[0], $parts[1] ?? null];
    }

    protected function load(): array
    {
        $path = app_path('Settings/Definitions');
        $definitions = [];

        if (! File::isDirectory($path)) {
            return $definitions;
        }

        foreach (File::files($path) as $file) {
            $group = Str::snake($file->getFilenameWithoutExtension());
            $definition = require $file->getPathname();

            if (! is_array($definition) || ! isset($definition['parameters'])) {
                continue;
            }

            $definitions[$group] = $definition;
        }

        ksort($definitions);

        return $definitions;
    }
}
