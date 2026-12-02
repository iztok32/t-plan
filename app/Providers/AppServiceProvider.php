<?php

namespace App\Providers;

use App\Models\User;
use App\Observers\UserDirectoryObserver;
use App\Settings\SettingsManager;
use App\Settings\SettingsRegistry;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(SettingsRegistry::class);
        $this->app->singleton(SettingsManager::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        // Za reverse proxyjem aplikacija vidi le HTTP; povezave in assets naj sledijo APP_URL.
        if (str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        User::observe(UserDirectoryObserver::class);
    }
}
