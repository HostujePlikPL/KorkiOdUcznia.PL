<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use PDO;
use Throwable;

class EnsureDatabaseCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'app:ensure-database';

    /**
     * The console command description.
     */
    protected $description = 'Tworzy lokalną bazę danych MySQL/MariaDB z konfiguracji .env, jeśli jeszcze nie istnieje.';

    public function handle(): int
    {
        $connection = config('database.default');

        if (! in_array($connection, ['mysql', 'mariadb'], true)) {
            $this->info("Połączenie [{$connection}] nie wymaga tworzenia bazy MySQL.");

            return self::SUCCESS;
        }

        $config = config("database.connections.{$connection}");
        $host = $config['host'] ?? '127.0.0.1';
        $port = $config['port'] ?? 3306;
        $database = $config['database'] ?? 'korkioducznia';
        $username = $config['username'] ?? 'root';
        $password = $config['password'] ?? '';
        $charset = $config['charset'] ?? 'utf8mb4';
        $collation = $config['collation'] ?? 'utf8mb4_unicode_ci';

        if (! preg_match('/^[A-Za-z0-9_]+$/', (string) $database)) {
            $this->error("Nieprawidłowa nazwa bazy danych: {$database}");

            return self::FAILURE;
        }

        try {
            $dsn = "mysql:host={$host};port={$port};charset={$charset}";
            $pdo = new PDO($dsn, $username, $password, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            ]);

            $pdo->exec(
                "CREATE DATABASE IF NOT EXISTS `{$database}` CHARACTER SET {$charset} COLLATE {$collation}"
            );

            $this->info("Baza danych [{$database}] jest gotowa na {$host}:{$port}.");

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->error('Nie udało się połączyć z serwerem MySQL/MariaDB: '.$e->getMessage());

            return self::FAILURE;
        }
    }
}
