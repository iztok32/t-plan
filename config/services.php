<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    // Imenik podjetij (t-plan-imenik): mobilna aplikacija po e-pošti najde to namestitev.
    // Brez URL-ja in ključa je sinhronizacija izklopljena.
    'directory' => [
        'url' => env('DIRECTORY_URL'),
        'key' => env('DIRECTORY_API_KEY'),
    ],

    // Mobilna aplikacija: življenjska doba žetona po prijavi (dni). Po izteku se je treba ponovno prijaviti.
    'mobile' => [
        'token_lifetime_days' => (int) env('MOBILE_TOKEN_LIFETIME_DAYS', 90),
    ],

];
