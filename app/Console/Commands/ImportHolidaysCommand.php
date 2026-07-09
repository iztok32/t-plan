<?php

namespace App\Console\Commands;

use App\Models\Holiday;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class ImportHolidaysCommand extends Command
{
    protected $signature = 'holidays:import {year} {country_code=SI}';
    protected $description = 'Uvozi praznike za dano leto in državo iz Nager.Date API-ja (https://date.nager.at)';

    public function handle(): int
    {
        $year = (int) $this->argument('year');
        $countryCode = strtoupper($this->argument('country_code'));

        $response = Http::get("https://date.nager.at/api/v3/PublicHolidays/{$year}/{$countryCode}");

        if ($response->failed()) {
            $this->error("Napaka pri pridobivanju praznikov za {$countryCode} {$year} (HTTP {$response->status()}).");

            return self::FAILURE;
        }

        $inserted = 0;
        $updated = 0;

        foreach ($response->json() ?? [] as $holiday) {
            $isPublic = in_array('Public', $holiday['types'] ?? []);

            $record = Holiday::updateOrCreate(
                ['country_code' => $countryCode, 'date' => $holiday['date']],
                ['title' => $holiday['localName'], 'work_free_day' => $isPublic]
            );

            $record->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        $this->info("Uvoz končan: {$inserted} novih, {$updated} posodobljenih praznikov za {$countryCode} {$year}.");

        return self::SUCCESS;
    }
}
