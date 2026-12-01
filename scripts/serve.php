<?php

declare(strict_types=1);

/**
 * Szybki launcher lokalnego serwera HTTP PHP z automatycznie włączonym OPcache, JIT i fileinfo.
 */
$root = dirname(__DIR__);
$extDir = dirname(PHP_BINARY).DIRECTORY_SEPARATOR.'ext';
$flags = [];

$opcachePath = $extDir.DIRECTORY_SEPARATOR.'php_opcache.dll';
if (is_file($opcachePath)) {
    $flags[] = '-d zend_extension='.escapeshellarg($opcachePath);
    $flags[] = '-d opcache.enable=1';
    $flags[] = '-d opcache.enable_cli=1';
    $flags[] = '-d opcache.revalidate_freq=2';
    $flags[] = '-d opcache.jit=tracing';
    $flags[] = '-d opcache.jit_buffer_size=64M';
}

$fileinfoPath = $extDir.DIRECTORY_SEPARATOR.'php_fileinfo.dll';
if (! extension_loaded('fileinfo')) {
    $flags[] = is_file($fileinfoPath)
        ? '-d extension='.escapeshellarg($fileinfoPath)
        : '-d extension=fileinfo';
}

$host = getenv('APP_SERVE_HOST') ?: '127.0.0.1';
$port = getenv('APP_SERVE_PORT') ?: '8000';
$router = $root.DIRECTORY_SEPARATOR.'vendor'.DIRECTORY_SEPARATOR.'laravel'.DIRECTORY_SEPARATOR.'framework'.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'Illuminate'.DIRECTORY_SEPARATOR.'Foundation'.DIRECTORY_SEPARATOR.'resources'.DIRECTORY_SEPARATOR.'server.php';

chdir($root.DIRECTORY_SEPARATOR.'public');

echo "[KorkiOdUcznia] Start serwera PHP (OPcache + fileinfo) na http://{$host}:{$port}\n";

$command = escapeshellarg(PHP_BINARY).' '.implode(' ', $flags).' -S '.escapeshellarg("{$host}:{$port}").' '.escapeshellarg($router);
passthru($command, $exitCode);
exit((int) $exitCode);
