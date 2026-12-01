#!/usr/bin/env bash
set -euo pipefail

cd /var/www/html

export PORT="${PORT:-10000}"

mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache/data storage/logs storage/app/public bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache
rm -f public/hot

# Link symboliczny do publicznych uploadĂłw (awatarĂłw, zdjÄ™Ä‡ na tablicy)
php artisan storage:link --force || true

# OdĹ›wieĹĽenie cache pod bieĹĽÄ…ce zmienne Ĺ›rodowiskowe z Render
php artisan config:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    php artisan migrate --force
fi

# WstrzykniÄ™cie portu Render do konfiguracji Nginx
envsubst '${PORT}' < /var/www/html/docker/nginx.conf > /etc/nginx/sites-available/default
ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default

# Uruchomienie lokalnego serwera Socket.IO + PeerJS w tle
REALTIME_PORT=3001 REALTIME_HOST=127.0.0.1 node /var/www/html/realtime/server.mjs &

# Uruchomienie PHP-FPM oraz Nginx na pierwszym planie
php-fpm -D
exec nginx -g "daemon off;"
