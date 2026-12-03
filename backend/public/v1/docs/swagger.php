<?php

require_once __DIR__ . '/../../../vendor/autoload.php';

$openapi = \OpenApi\Generator::scan([
    __DIR__ . '/doc_setup.php',
    __DIR__ . '/../../../rest/routes'
]);

$document = json_decode($openapi->toJson(), true, 512, JSON_THROW_ON_ERROR);

$privatePaths = [
    '/me', '/users', '/user/{id}', '/orders', '/order/{id}',
    '/order-items', '/order-item/{id}'
];

foreach ($document['paths'] as $path => &$operations) {
    foreach (['get', 'post', 'patch', 'delete'] as $method) {
        if (!isset($operations[$method])) {
            continue;
        }

        $operation = &$operations[$method];
        $adminOnly = in_array($path, ['/users', '/user/{id}'], true)
            || in_array($method, ['post', 'patch', 'delete'], true) && strpos($path, '/auth/') !== 0;

        if ($adminOnly || in_array($path, $privatePaths, true)) {
            $operation['security'] = [['bearerAuth' => []]];
            $operation['responses'][401] = ['description' => 'JWT missing, invalid or expired'];
        }

        if ($adminOnly) {
            $operation['responses'][403] = ['description' => 'Administrator role required'];
        }

        unset($operation);
    }
}
unset($operations);

$document['paths']['/orders']['get']['description'] =
    'Customers see their own orders. Administrators see all orders.';
$document['paths']['/order/{id}']['get']['description'] =
    'Customers can look up their own orders. Administrators can look up any order.';
$document['paths']['/order-items']['get']['description'] =
    'Customers must give an order_id they own. Administrators may omit order_id to list all items.';
$document['paths']['/order-items']['get']['parameters'][] = [
    'name' => 'order_id',
    'in' => 'query',
    'description' => 'Required for customers. Optional for administrators.',
    'schema' => ['type' => 'integer', 'minimum' => 1]
];
$document['paths']['/order-items']['get']['responses'][400] = [
    'description' => 'A valid order_id is required'
];
$document['paths']['/order-items']['get']['responses'][404] = [
    'description' => 'Order not found'
];
$document['paths']['/order-item/{id}']['get']['description'] =
    'Customers can look up items from their own orders. Administrators can look up any item.';

header('Content-Type: application/json; charset=utf-8');

echo json_encode($document, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
