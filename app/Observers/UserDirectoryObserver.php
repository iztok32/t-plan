<?php

namespace App\Observers;

use App\Jobs\SyncUserToDirectory;
use App\Models\User;
use App\Services\DirectoryClient;

/**
 * Ob spremembah uporabnikov posodobi imenik podjetij.
 * V imeniku so samo aktivni in neizbrisani uporabniki.
 */
class UserDirectoryObserver
{
    public function __construct(private DirectoryClient $directory) {}

    public function created(User $user): void
    {
        if ($user->is_active) {
            $this->dispatch($user->email, SyncUserToDirectory::ADD);
        }
    }

    public function updated(User $user): void
    {
        if (! $user->wasChanged(['email', 'is_active'])) {
            return;
        }

        if ($user->wasChanged('email')) {
            $this->dispatch((string) $user->getOriginal('email'), SyncUserToDirectory::REMOVE);
        }

        $this->dispatch(
            $user->email,
            $user->is_active && ! $user->trashed() ? SyncUserToDirectory::ADD : SyncUserToDirectory::REMOVE,
        );
    }

    /** Velja za mehko in trajno brisanje. */
    public function deleted(User $user): void
    {
        $this->dispatch($user->email, SyncUserToDirectory::REMOVE);
    }

    public function restored(User $user): void
    {
        if ($user->is_active) {
            $this->dispatch($user->email, SyncUserToDirectory::ADD);
        }
    }

    private function dispatch(string $email, string $action): void
    {
        if ($email === '' || ! $this->directory->enabled()) {
            return;
        }

        // Po potrditvi transakcije, da imenik ne dobi uporabnika, ki ni bil shranjen.
        SyncUserToDirectory::dispatch($email, $action)->afterCommit();
    }
}
