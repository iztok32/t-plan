<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;

/**
 * Odjemalec za imenik podjetij (t-plan-imenik).
 * Imeniku sporoča e-poštne naslove aktivnih uporabnikov, da jih mobilna aplikacija
 * lahko poveže s to namestitvijo. Imenik hrani le zgoščene vrednosti naslovov.
 */
class DirectoryClient
{
    public function enabled(): bool
    {
        return filled(config('services.directory.url')) && filled(config('services.directory.key'));
    }

    /** @throws RequestException */
    public function addUser(string $email): void
    {
        $this->request()->post('/api/v1/users', ['email' => $email])->throw();
    }

    /** @throws RequestException */
    public function removeUser(string $email): void
    {
        $this->request()->delete('/api/v1/users', ['email' => $email])->throw();
    }

    /**
     * Zamenja celoten seznam uporabnikov te namestitve v imeniku.
     *
     * @param  list<string>  $emails
     *
     * @throws RequestException
     */
    public function sync(array $emails): int
    {
        return (int) $this->request()
            ->timeout(120)
            ->put('/api/v1/users', ['emails' => array_values($emails)])
            ->throw()
            ->json('users_count');
    }

    /**
     * @return array<string, mixed>
     *
     * @throws RequestException
     */
    public function status(): array
    {
        return $this->request()->get('/api/v1/tenant')->throw()->json();
    }

    private function request(): PendingRequest
    {
        return Http::baseUrl(rtrim((string) config('services.directory.url'), '/'))
            ->withToken((string) config('services.directory.key'))
            ->acceptJson()
            ->timeout(10);
    }
}
