<?php
// ============================================
// CHECK SESSION API
// Returns current user session status
// ============================================

session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');

require_once '../../config/session_config.php';

$response = [
    'logged_in' => false,
    'user_type' => 'guest',
    'user' => null
];

if (isCustomerLoggedIn()) {
    $response['logged_in'] = true;
    $response['user_type'] = 'customer';
    $response['user'] = [
        'id' => $_SESSION['customer_id'],
        'name' => $_SESSION['customer_name'],
        'email' => $_SESSION['customer_email'],
        'first_name' => $_SESSION['customer_first_name'],
        'last_name' => $_SESSION['customer_last_name']
    ];
} elseif (isTraderLoggedIn()) {
    $response['logged_in'] = true;
    $response['user_type'] = 'trader';
    $response['user'] = [
        'id' => $_SESSION['trader_id'],
        'name' => $_SESSION['trader_name'],
        'username' => $_SESSION['trader_username'],
        'email' => $_SESSION['trader_email']
    ];
} elseif (isAdminLoggedIn()) {
    $response['logged_in'] = true;
    $response['user_type'] = 'admin';
    $response['user'] = [
        'id' => $_SESSION['admin_id'],
        'name' => $_SESSION['admin_name'],
        'username' => $_SESSION['admin_username'],
        'email' => $_SESSION['admin_email'],
        'role' => $_SESSION['admin_role']
    ];
}

echo json_encode($response);
?>