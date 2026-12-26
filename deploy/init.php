<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

// Run only inside the container, outside Apache's document root.
require_once __DIR__ . '/html/backend/Database.php';

if (!preg_match('/^[a-f0-9]{64}$/iD', Config::JWT_SECRET() ?: '')) {
    throw new RuntimeException("Set JWT_SECRET to 64 hexadecimal characters.");
}
$db = Database::connect();
if (!$db->query('SHOW TABLES')->fetchColumn()) {
    $sql = file_get_contents(__DIR__ . '/aurora_shoes.sql');
    // Keep the database selected by the hosting provider.
    $db->exec(substr($sql, strpos($sql, 'CREATE TABLE users')));
}
foreach (['users', 'categories', 'products', 'orders', 'order_items', 'reviews'] as $table) {
    $db->query("SELECT 1 FROM `$table` LIMIT 1");
}
