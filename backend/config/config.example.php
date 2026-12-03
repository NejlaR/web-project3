<?php

class Config
{
    public static function DB_HOST()
    {
        return 'localhost';
    }

    public static function DB_PORT()
    {
        return 3306;
    }

    public static function DB_NAME()
    {
        return 'aurora_shoes';
    }

    public static function DB_USER()
    {
        return 'root';
    }

    public static function DB_PASSWORD()
    {
        return 'YOUR_PASSWORD';
    }

    public static function JWT_SECRET()
    {
        return 'YOUR_64_HEX_CHARACTER_SECRET';
    }
}
