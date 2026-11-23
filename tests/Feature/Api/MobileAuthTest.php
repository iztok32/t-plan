<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_info_is_public(): void
    {
        $this->getJson('/api/mobile/info')
            ->assertOk()
            ->assertJsonStructure(['name', 'logo_url', 'api_version']);
    }

    public function test_user_can_log_in_and_receive_token(): void
    {
        $user = User::factory()->create(['is_active' => true]);

        $response = $this->postJson('/api/mobile/login', [
            'email' => $user->email,
            'password' => 'password',
            'device_name' => 'Test phone',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'roles', 'permissions']])
            ->assertJsonPath('user.id', $user->id);

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'Test phone',
        ]);
    }

    public function test_token_expires_after_configured_lifetime(): void
    {
        config(['services.mobile.token_lifetime_days' => 30]);
        $user = User::factory()->create(['is_active' => true]);

        $token = $this->postJson('/api/mobile/login', [
            'email' => $user->email,
            'password' => 'password',
            'device_name' => 'Test phone',
        ])->assertOk()->assertJsonStructure(['expires_at'])->json('token');

        $stored = $user->tokens()->first();
        $this->assertTrue($stored->expires_at->between(now()->addDays(30)->subMinute(), now()->addDays(30)->addMinute()));

        $this->withToken($token)->getJson('/api/mobile/me')->assertOk();

        $this->travel(31)->days();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/mobile/me')->assertUnauthorized();
    }

    public function test_logout_with_session_cookie_does_not_fail(): void
    {
        $user = User::factory()->create(['is_active' => true]);

        // Prijava prek seje (TransientToken) nima žetona za preklic.
        $this->actingAs($user, 'web')
            ->withHeader('Referer', config('app.url'))
            ->postJson('/api/mobile/logout')
            ->assertSuccessful();
    }

    public function test_login_fails_with_wrong_password(): void
    {
        $user = User::factory()->create(['is_active' => true]);

        $this->postJson('/api/mobile/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
            'device_name' => 'Test phone',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_inactive_user_cannot_log_in(): void
    {
        $user = User::factory()->create(['is_active' => false]);

        $this->postJson('/api/mobile/login', [
            'email' => $user->email,
            'password' => 'password',
            'device_name' => 'Test phone',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_me_requires_token(): void
    {
        $this->getJson('/api/mobile/me')->assertUnauthorized();
    }

    public function test_me_returns_user_for_valid_token(): void
    {
        $user = User::factory()->create(['is_active' => true]);
        $token = $user->createToken('Test phone')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/mobile/me')
            ->assertOk()
            ->assertJsonPath('email', $user->email);
    }

    public function test_deactivated_user_token_is_rejected(): void
    {
        $user = User::factory()->create(['is_active' => true]);
        $token = $user->createToken('Test phone')->plainTextToken;
        $user->update(['is_active' => false]);

        $this->withToken($token)->getJson('/api/mobile/me')->assertUnauthorized();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_logout_revokes_current_token(): void
    {
        $user = User::factory()->create(['is_active' => true]);
        $token = $user->createToken('Test phone')->plainTextToken;

        $this->withToken($token)->postJson('/api/mobile/logout')->assertNoContent();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }
}
