<?php

class Config
{
    public const DB_SSL_CA = '/etc/ssl/certs/ca-certificates.crt';

    public static function DB_HOST() { return getenv('MYSQLHOST'); }
    public static function DB_PORT() { return getenv('MYSQLPORT') ?: 3306; }
    public static function DB_NAME() { return getenv('MYSQLDATABASE'); }
    public static function DB_USER() { return getenv('MYSQLUSER'); }
    public static function DB_PASSWORD() { return getenv('MYSQLPASSWORD'); }
    public static function JWT_SECRET() { return getenv('JWT_SECRET'); }
}
