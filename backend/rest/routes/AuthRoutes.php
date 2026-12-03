<?php

Flight::route('POST /auth/register', function () {
    $data = Flight::request()->data->getData();
    $data['role'] = 'customer';

    try {
        $userId = Flight::user_service()->add($data);
    } catch (InvalidArgumentException $exception) {
        Flight::json(['message' => $exception->getMessage()], 400);
        return;
    }

    RequestLogger::write('info', 'Registration succeeded user=' . $userId . ' role=customer');

    Flight::json([
        'message' => 'Account created successfully.',
        'user_id' => (int) $userId
    ], 201);
});

Flight::route('POST /auth/login', function () {
    $data = Flight::request()->data->getData();

    $user = Flight::user_service()->verifyCredentials(
        $data['email'] ?? null,
        $data['password'] ?? null
    );

    if ($user === null) {
        RequestLogger::write('error', 'Login failed');
        Flight::json(['message' => 'Invalid email or password.'], 401);
        return;
    }

    $secret = Config::JWT_SECRET();

    if (strlen($secret) !== 64 || !ctype_xdigit($secret)) {
        throw new RuntimeException('Invalid JWT secret configuration.');
    }

    $now = time();

    $token = \Firebase\JWT\JWT::encode([
        'iss' => 'aurora-shoes',
        'sub' => (string) $user['user_id'],
        'iat' => $now,
        'exp' => $now + 3600
    ], hex2bin($secret), 'HS256');

    Flight::set('auth.user', $user);
    RequestLogger::write('info', 'Login succeeded user=' . $user['user_id'] . ' role=' . $user['role']);

    Flight::json([
        'token' => $token,
        'user' => $user
    ]);
});

Flight::route('GET /me', function () {
    Flight::json(Flight::get('auth.user'));
})->addMiddleware(new AuthMiddleware());