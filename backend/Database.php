<?php

require_once __DIR__ . '/config/config.php';

class Database
{
    private static $connection = null;

    public static function connect()
    {
        if (self::$connection === null) {
            $dsn = 'mysql:host=' . Config::DB_HOST()
                . ';port=' . Config::DB_PORT()
                . ';dbname=' . Config::DB_NAME()
                . ';charset=utf8mb4';

            $tls = [];
            if (defined('Config::DB_SSL_CA')) {
                $tls = [
                    PDO::MYSQL_ATTR_SSL_CA => Config::DB_SSL_CA,
                    PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT => true
                ];
            }

            self::$connection = new PDO(
                $dsn,
                Config::DB_USER(),
                Config::DB_PASSWORD(),
                $tls + [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES => false
                ]
            );
        }

        return self::$connection;
    }
}