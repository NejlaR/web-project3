<?php

class RequestLogger
{
    public static function start()
    {
        register_shutdown_function(function () {
            $request = Flight::request();
            $user = Flight::get('auth.user');
            $status = Flight::response()->status();

            if ($user === null) {
                try {
                    $user = AuthMiddleware::userFromAuthorization(
                        $request->getHeader('Authorization')
                    );
                } catch (Throwable $exception) {
                    self::write('error', 'Could not identify request user: ' . $exception->getMessage());
                }
            }
            $path = parse_url($request->url, PHP_URL_PATH) ?: '/';

            $message = sprintf(
                '%s %s %d user=%s role=%s',
                $request->method,
                $path,
                $status,
                $user['user_id'] ?? 'guest',
                $user['role'] ?? 'guest'
            );

            self::write('info', $message);

            if (in_array($status, [401, 403], true)) {
                self::write('error', 'Rejected request: ' . $message);
            }
        });
    }

    public static function write($level, $message)
    {
        $directory = __DIR__ . '/../logs';

        if (!is_dir($directory)) {
            @mkdir($directory, 0775, true);
        }

        $message = str_replace(["\r", "\n"], ' ', $message);
        $line = sprintf(
            "[%s] %s %s\n",
            date('Y-m-d H:i:s'),
            strtoupper($level),
            $message
        );

        if (@file_put_contents("$directory/$level.log", $line, FILE_APPEND | LOCK_EX) === false) {
            error_log(rtrim($line));
        }
    }
}