<?php

use App\Helpers\SmsHelper;
use App\Settings\SettingsManager;

if (! function_exists('setting')) {
    /**
     * Prebere vrednost parametra (npr. setting('general.company_name')).
     * Brez ključa vrne instanco SettingsManager za napredno uporabo.
     */
    function setting(?string $key = null, $default = null)
    {
        $manager = app(SettingsManager::class);

        if ($key === null) {
            return $manager;
        }

        return $manager->get($key, $default);
    }
}

if (!function_exists('sendSms')) {
    /**
     * Send SMS message to GSM number
     *
     * @param string $gsmNumber
     * @param string $messageText
     * @return array
     */
    function sendSms(string $gsmNumber, string $messageText): array
    {
        return SmsHelper::sendSms($gsmNumber, $messageText);
    }
}
