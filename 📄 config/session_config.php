<?php
// ============================================
// SESSION CONFIGURATION
// ============================================

// Start session if not already started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Session timeout (30 minutes)
define('SESSION_TIMEOUT', 1800);

// Check session timeout
function checkSessionTimeout() {
    if (isset($_SESSION['LAST_ACTIVITY']) && (time() - $_SESSION['LAST_ACTIVITY'] > SESSION_TIMEOUT)) {
        session_unset();
        session_destroy();
        return false;
    }
    $_SESSION['LAST_ACTIVITY'] = time();
    return true;
}

// Check if customer is logged in
function isCustomerLoggedIn() {
    return isset($_SESSION['customer_id']) && isset($_SESSION['customer_logged_in']) && $_SESSION['customer_logged_in'] === true;
}

// Check if trader is logged in
function isTraderLoggedIn() {
    return isset($_SESSION['trader_id']) && isset($_SESSION['trader_logged_in']) && $_SESSION['trader_logged_in'] === true;
}

// Check if admin is logged in
function isAdminLoggedIn() {
    return isset($_SESSION['admin_logged_in']) && $_SESSION['admin_logged_in'] === true;
}

// Get current user type
function getUserType() {
    if (isAdminLoggedIn()) return 'admin';
    if (isTraderLoggedIn()) return 'trader';
    if (isCustomerLoggedIn()) return 'customer';
    return 'guest';
}

// Require authentication
function requireAuth($userType = null) {
    $currentUserType = getUserType();
    
    if ($currentUserType === 'guest') {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Authentication required', 'redirect' => 'login.html']);
        exit;
    }
    
    if ($userType && $currentUserType !== $userType) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Access denied', 'redirect' => 'unauthorized.html']);
        exit;
    }
    
    return true;
}
?>