<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DirectorySyncTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.directory.url' => 'https://imenik.test',
            'services.directory.key' => 'tpd_test',
        ]);

        Http::fake([
            'imenik.test/api/v1/tenant' => Http::response(['name' => 'Test', 'base_url' => 'https://t.test']),
            'imenik.test/api/v1/users' => Http::sequence()
                ->whenEmpty(Http::response(['users_count' => 0])),
        ]);
    }

    public function test_new_active_user_is_added(): void
    {
        User::factory()->create(['email' => 'ana@firma.si', 'is_active' => true]);

        Http::assertSent(fn (Request $r) => $r->method() === 'POST'
            && $r->url() === 'https://imenik.test/api/v1/users'
            && $r['email'] === 'ana@firma.si'
            && $r->hasHeader('Authorization', 'Bearer tpd_test'));
    }

    public function test_inactive_user_is_not_added(): void
    {
        User::factory()->create(['is_active' => false]);

        Http::assertNothingSent();
    }

    public function test_email_change_removes_old_and_adds_new(): void
    {
        $user = User::factory()->create(['email' => 'star@firma.si', 'is_active' => true]);
        $user->update(['email' => 'nov@firma.si']);

        Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && $r['email'] === 'star@firma.si');
        Http::assertSent(fn (Request $r) => $r->method() === 'POST' && $r['email'] === 'nov@firma.si');
    }

    public function test_deactivation_and_deletion_remove_user(): void
    {
        $user = User::factory()->create(['email' => 'ana@firma.si', 'is_active' => true]);
        $user->update(['is_active' => false]);
        $user->delete();

        $this->assertCount(2, Http::recorded(fn (Request $r) => $r->method() === 'DELETE' && $r['email'] === 'ana@firma.si'));
    }

    public function test_unrelated_changes_do_not_call_directory(): void
    {
        $user = User::factory()->create(['is_active' => true]);
        Http::fake(); // ponastavi posnete zahteve
        $user->update(['name' => 'Drugo ime']);

        Http::assertNothingSent();
    }

    public function test_disabled_when_not_configured(): void
    {
        config(['services.directory.url' => null]);

        User::factory()->create(['is_active' => true]);

        Http::assertNothingSent();
    }

    public function test_full_sync_command_sends_only_active_users(): void
    {
        User::factory()->create(['email' => 'ana@firma.si', 'is_active' => true]);
        User::factory()->create(['email' => 'bor@firma.si', 'is_active' => false]);
        User::factory()->create(['email' => 'izbrisan@firma.si', 'is_active' => true])->delete();

        $this->artisan('directory:sync')->assertSuccessful();

        Http::assertSent(fn (Request $r) => $r->method() === 'PUT'
            && $r['emails'] === ['ana@firma.si']);
    }
}
