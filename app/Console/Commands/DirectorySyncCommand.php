<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\DirectoryClient;
use Illuminate\Console\Command;
use Illuminate\Http\Client\RequestException;
use Throwable;

class DirectorySyncCommand extends Command
{
    protected $signature = 'directory:sync {--check : Samo preveri povezavo z imenikom}';

    protected $description = 'Pošlje imeniku podjetij celoten seznam aktivnih uporabnikov (za mobilno aplikacijo)';

    public function handle(DirectoryClient $directory): int
    {
        if (! $directory->enabled()) {
            $this->error('Imenik ni nastavljen (DIRECTORY_URL, DIRECTORY_API_KEY).');

            return self::FAILURE;
        }

        try {
            $status = $directory->status();
            $name = $status['name'] ?? '?';
            $baseUrl = $status['base_url'] ?? config('services.directory.url');
            $this->info("Povezano z imenikom kot: {$name} ({$baseUrl})");

            if ($this->option('check')) {
                return self::SUCCESS;
            }

            $emails = User::query()
                ->where('is_active', true)
                ->whereNotNull('email')
                ->pluck('email')
                ->all();

            $count = $directory->sync($emails);
            $this->info("Sinhroniziranih uporabnikov: {$count}");

            return self::SUCCESS;
        } catch (RequestException $e) {
            $this->error("Imenik je vrnil napako {$e->response->status()}: {$e->response->body()}");
        } catch (Throwable $e) {
            $this->error('Povezava z imenikom ni uspela: '.$e->getMessage());
        }

        return self::FAILURE;
    }
}
