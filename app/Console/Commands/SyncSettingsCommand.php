<?php

namespace App\Console\Commands;

use App\Settings\SettingsManager;
use Illuminate\Console\Command;

class SyncSettingsCommand extends Command
{
    protected $signature = 'settings:sync';
    protected $description = 'Ustvari manjkajoče parametre v bazi s privzetimi vrednostmi iz definicij';

    public function handle(SettingsManager $settings): int
    {
        $created = $settings->sync();

        $this->info($created > 0
            ? "Ustvarjenih {$created} novih parametrov s privzetimi vrednostmi."
            : 'Vsi definirani parametri že obstajajo.');

        return self::SUCCESS;
    }
}
