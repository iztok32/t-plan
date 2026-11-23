<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\Mobile\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    /**
     * Različica mobilnega API-ja. Povečaj ob nezdružljivih spremembah,
     * da lahko aplikacija zazna zastarel strežnik.
     */
    public const API_VERSION = 1;

    /**
     * Javni podatki o namestitvi. Aplikacija z njimi preveri, da na naslovu teče t-plan.
     */
    public function info(): JsonResponse
    {
        return response()->json([
            'name' => setting('general.company_name') ?: config('app.name'),
            'logo_url' => null,
            'api_version' => self::API_VERSION,
        ]);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = $request->authenticate();

        $expiresAt = now()->addDays(config('services.mobile.token_lifetime_days'));
        $token = $user->createToken($request->string('device_name'), ['*'], $expiresAt)->plainTextToken;

        return response()->json([
            'token' => $token,
            'expires_at' => $expiresAt->toIso8601String(),
            'user' => $this->userPayload($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->userPayload($request->user()));
    }

    public function logout(Request $request): Response
    {
        // Pri prijavi s piškotkom (TransientToken) ni žetona za preklic.
        $token = $request->user()->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        return response()->noContent();
    }

    /**
     * @return array<string, mixed>
     */
    private function userPayload(User $user): array
    {
        $user->loadMissing('roles.permissions');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'roles' => $user->roles->pluck('slug')->values(),
            'permissions' => $user->roles->pluck('permissions')->flatten()->pluck('slug')->unique()->values(),
        ];
    }
}
