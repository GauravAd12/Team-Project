<?php
// ============================================
// ADMIN LOGIN API
// Handles admin authentication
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
    // Get admin from database
    $sql = "SELECT 
                admin_id, 
                username, 
                password_hash, 
                full_name, 
                email,
                role
            FROM admins 
            WHERE username = :username AND account_status = 'active'";
    
    $stmt = oci_parse($conn, $sql);
    oci_bind_by_name($stmt, ':username', $username);
    oci_execute($stmt);
    
    $admin = oci_fetch_assoc($stmt);
    
    if (!$admin) {
        echo json_encode([
            'success' => false,
            'message' => 'Invalid username or password'
        ]);
        exit;
    }
    
    // Verify password
    if (password_verify($password, $admin['PASSWORD_HASH'])) {
        // Set session variables
        $_SESSION['admin_id'] = $admin['ADMIN_ID'];
        $_SESSION['admin_name'] = $admin['FULL_NAME'];
        $_SESSION['admin_username'] = $admin['USERNAME'];
        $_SESSION['admin_email'] = $admin['EMAIL'];
        $_SESSION['admin_role'] = $admin['ROLE'];
        $_SESSION['admin_logged_in'] = true;
        $_SESSION['LAST_ACTIVITY'] = time();
        
        // Update last login time
        $updateSql = "UPDATE admins SET last_login = SYSDATE WHERE admin_id = :admin_id";
        $updateStmt = oci_parse($conn, $updateSql);
        oci_bind_by_name($updateStmt, ':admin_id', $admin['ADMIN_ID']);
        oci_execute($updateStmt);
        
        echo json_encode([
            'success' => true,
            'message' => 'Admin login successful',
            'admin' => [
                'id' => $admin['ADMIN_ID'],
                'name' => $admin['FULL_NAME'],
                'username' => $admin['USERNAME'],
                'email' => $admin['EMAIL'],
                'role' => $admin['ROLE']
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