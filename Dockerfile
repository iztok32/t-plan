# syntax=docker/dockerfile:1

############################################
# 1) Frontend (Vite + React + TypeScript + Tailwind)
############################################
FROM node:22-alpine AS assets
WORKDIR /app

# VITE_* se vgradi v assete ob gradnji (naslov zavihka)
ENV VITE_APP_NAME=T-Plan

COPY package.json package-lock.json ./
RUN npm ci

COPY vite.config.js tsconfig.json ./
COPY resources ./resources
COPY public ./public
RUN npm run build

############################################
# 2) Aplikacija (PHP-FPM + nginx)
############################################
FROM serversideup/php:8.5-fpm-nginx AS app

USER root
RUN install-php-extensions intl gd exif bcmath

# Razporejevalnik in queue worker kot s6 storitvi v istem vsebniku (po migracijah, skupaj s php-fpm)
COPY docker/s6-rc.d/laravel-scheduler /etc/s6-overlay/s6-rc.d/laravel-scheduler
COPY docker/s6-rc.d/laravel-queue /etc/s6-overlay/s6-rc.d/laravel-queue
RUN chmod +x /etc/s6-overlay/s6-rc.d/laravel-scheduler/run /etc/s6-overlay/s6-rc.d/laravel-queue/run \
    && touch /etc/s6-overlay/user-bundles.d/user/contents.d/laravel-scheduler \
             /etc/s6-overlay/user-bundles.d/user/contents.d/laravel-queue
USER www-data

ENV PHP_OPCACHE_ENABLE=1 \
    AUTORUN_ENABLED=true \
    AUTORUN_LARAVEL_MIGRATION=true \
    AUTORUN_LARAVEL_STORAGE_LINK=true

WORKDIR /var/www/html

# Odvisnosti PHP (ločen sloj, da se ob spremembi kode ne nameščajo znova)
COPY --chown=www-data:www-data composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-scripts --no-autoloader --prefer-dist

COPY --chown=www-data:www-data . .
COPY --chown=www-data:www-data --from=assets /app/public/build ./public/build

# Mape za volumna (storage/app/public in storage/app/private) naj bodo v lasti www-data,
# da Docker nov poimenovan volumen inicializira s pravim lastništvom.
RUN mkdir -p storage/app/public storage/app/private \
    && composer dump-autoload --optimize --classmap-authoritative --no-dev \
    && php artisan package:discover --ansi
