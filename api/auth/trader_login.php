<?php
// ============================================
// TRADER LOGIN API
// Handles trader authentication
// ============================================

session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../config/db_connection.php';
require_once '../../config/session_config.php';

$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode([
        'success' => false,
        'message' => 'Invalid request data'
    ]);
    exit;
}

$username = trim($data['username'] ?? '');
$password = $data['password'] ?? '';

if (empty($username) || empty($password)) {
    echo json_encode([
        'success' => false,
        'message' => 'Username and password are required'
    ]);
    exit;
}

try {
    // Get trader from database
    $sql = "SELECT 
                trader_id, 
                trader_name, 
                username, 
                password_hash, 
                contact_email, 
                contact_phone,
                trader_description,
                account_status
            FROM traders 
            WHERE username = :username";
    
    $stmt = oci_parse($conn, $sql);
    oci_bind_by_name($stmt, ':username', $username);
    oci_execute($stmt);
    
    $trader = oci_fetch_assoc($stmt);
    
    if (!$trader) {
        echo json_encode([
            'success' => false,
            'message' => 'Invalid username or password'
        ]);
        exit;
    }
    
    // Check account status
    if ($trader['ACCOUNT_STATUS'] === 'suspended') {
        echo json_encode([
            'success' => false,
            'message' => 'Your account has been suspended. Please contact admin.'
        ]);
        exit;
    }
    
    // Verify password
    if (password_verify($password, $trader['PASSWORD_HASH'])) {
        // Set session variables
        $_SESSION['trader_id'] = $trader['TRADER_ID'];
        $_SESSION['trader_name'] = $trader['TRADER_NAME'];
        $_SESSION['trader_username'] = $trader['USERNAME'];
        $_SESSION['trader_email'] = $trader['CONTACT_EMAIL'];
        $_SESSION['trader_phone'] = $trader['CONTACT_PHONE'];
        $_SESSION['trader_logged_in'] = true;
        $_SESSION['LAST_ACTIVITY'] = time();
        
        // Update last login time
        $updateSql = "UPDATE traders SET last_login = SYSDATE WHERE trader_id = :trader_id";
        $updateStmt = oci_parse($conn, $updateSql);
        oci_bind_by_name($updateStmt, ':trader_id', $trader['TRADER_ID']);
        oci_execute($updateStmt);
        
        echo json_encode([
            'success' => true,
            'message' => 'Login successful',
            'trader' => [
                'id' => $trader['TRADER_ID'],
                'name' => $trader['TRADER_NAME'],
                'username' => $trader['USERNAME'],
                'email' => $trader['CONTACT_EMAIL'],
                'phone' => $trader['CONTACT_PHONE']
            ]
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Invalid username or password'
        ]);
    }
    
    oci_free_statement($stmt);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Login failed: ' . $e->getMessage()
    ]);
}

oci_close($conn);
?>