<?php

namespace App\Jobs;

use App\Services\DirectoryClient;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Doda ali odstrani en e-poštni naslov v imeniku podjetij.
 * Opravilo je idempotentno, zato ga je varno ponoviti.
 */
class SyncUserToDirectory implements ShouldQueue
{
    use Queueable;

    public const ADD = 'add';

    public const REMOVE = 'remove';

    public int $tries = 5;

    /** @var list<int> */
    public array $backoff = [10, 60, 300, 900];

    public function __construct(
        public string $email,
        public string $action,
    ) {}

    public function handle(DirectoryClient $directory): void
    {
        if (! $directory->enabled()) {
            return;
        }

        match ($this->action) {
            self::ADD => $directory->addUser($this->email),
            self::REMOVE => $directory->removeUser($this->email),
        };
    }
}
