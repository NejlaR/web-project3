<?php

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class AuthMiddleware
{
    public function before($params)
    {
        $authorization = Flight::request()->getHeader('Authorization');

        if (self::bearerToken($authorization) === null) {
            Flight::jsonHalt(['message' => 'Bearer token is required.'], 401);
            return;
        }

        $user = self::userFromAuthorization($authorization);

        if ($user === false) {
            Flight::jsonHalt(['message' => 'Invalid or expired token.'], 401);
            return;
        }

        Flight::set('auth.user', $user);
    }

    public static function userFromAuthorization($authorization)
    {
        $token = self::bearerToken($authorization);

        if ($token === null) {
            return false;
        }

        $secret = Config::JWT_SECRET();

        if (strlen($secret) !== 64 || !ctype_xdigit($secret)) {
            throw new RuntimeException('Invalid JWT secret configuration.');
        }

        try {
            $claims = JWT::decode($token, new Key(hex2bin($secret), 'HS256'));
        } catch (UnexpectedValueException | DomainException | TypeError $exception) {
            return false;
        }

        $userId = filter_var($claims->sub ?? null, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 1]
        ]);

        if (($claims->iss ?? null) !== 'aurora-shoes' || !isset($claims->exp) || $userId === false) {
            return false;
        }

        return Flight::user_service()->get_by_id($userId);
    }

    private static function bearerToken($authorization)
    {
        return preg_match('/^Bearer\s+(\S+)$/i', $authorization, $matches)
            ? $matches[1]
            : null;
    }
}