<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Odstrani potekle žetone mobilne aplikacije (veljavnost preverja Sanctum ob vsaki zahtevi).
Schedule::command('sanctum:prune-expired --hours=24')->daily();
