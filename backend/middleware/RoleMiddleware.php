<?php

class RoleMiddleware
{
    private $requiredRole;

    public function __construct($requiredRole)
    {
        $this->requiredRole = $requiredRole;
    }

    public function before($params)
    {
        $user = Flight::get('auth.user');

        if (($user['role'] ?? null) !== $this->requiredRole) {
            Flight::jsonHalt(['message' => 'Access denied.'], 403);
        }
    }
}
