<?php
// ============================================
// CUSTOMER LOGIN API
// Handles customer authentication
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

$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';
$rememberMe = isset($data['remember_me']) ? $data['remember_me'] : false;

if (empty($email) || empty($password)) {
    echo json_encode([
        'success' => false,
        'message' => 'Email and password are required'
    ]);
    exit;
}

try {
    // Get customer from database
    $sql = "SELECT 
                customer_id, 
                email, 
                password_hash, 
                first_name, 
                last_name, 
                phone, 
                address_line1,
                postcode,
                email_verified,
                account_status
            FROM customers 
            WHERE email = :email";
    
    $stmt = oci_parse($conn, $sql);
    oci_bind_by_name($stmt, ':email', $email);
    oci_execute($stmt);
    
    $customer = oci_fetch_assoc($stmt);
    
    if (!$customer) {
        echo json_encode([
            'success' => false,
            'message' => 'Invalid email or password'
        ]);
        exit;
    }
    
    // Check account status
    if ($customer['ACCOUNT_STATUS'] === 'suspended') {
        echo json_encode([
            'success' => false,
            'message' => 'Your account has been suspended. Please contact support.'
        ]);
        exit;
    }
    
    // Check email verification (optional for prototype)
    if ($customer['EMAIL_VERIFIED'] === 'N') {
        echo json_encode([
            'success' => false,
            'message' => 'Please verify your email address before logging in.'
        ]);
        exit;
    }
    
    // Verify password
    if (password_verify($password, $customer['PASSWORD_HASH'])) {
        // Set session variables
        $_SESSION['customer_id'] = $customer['CUSTOMER_ID'];
        $_SESSION['customer_email'] = $customer['EMAIL'];
        $_SESSION['customer_name'] = $customer['FIRST_NAME'] . ' ' . $customer['LAST_NAME'];
        $_SESSION['customer_first_name'] = $customer['FIRST_NAME'];
        $_SESSION['customer_last_name'] = $customer['LAST_NAME'];
        $_SESSION['customer_phone'] = $customer['PHONE'];
        $_SESSION['customer_address'] = $customer['ADDRESS_LINE1'];
        $_SESSION['customer_postcode'] = $customer['POSTCODE'];
        $_SESSION['customer_logged_in'] = true;
        $_SESSION['LAST_ACTIVITY'] = time();
        
        // Remember me functionality (set cookie)
        if ($rememberMe) {
            $token = bin2hex(random_bytes(32));
            setcookie('remember_token', $token, time() + (86400 * 30), "/");
            
            // Store token in database
            $updateSql = "UPDATE customers SET remember_token = :token WHERE customer_id = :customer_id";
            $updateStmt = oci_parse($conn, $updateSql);
            oci_bind_by_name($updateStmt, ':token', $token);
            oci_bind_by_name($updateStmt, ':customer_id', $customer['CUSTOMER_ID']);
            oci_execute($updateStmt);
        }
        
        // Update last login time
        $updateSql = "UPDATE customers SET last_login = SYSDATE WHERE customer_id = :customer_id";
        $updateStmt = oci_parse($conn, $updateSql);
        oci_bind_by_name($updateStmt, ':customer_id', $customer['CUSTOMER_ID']);
        oci_execute($updateStmt);
        
        echo json_encode([
            'success' => true,
            'message' => 'Login successful',
            'customer' => [
                'id' => $customer['CUSTOMER_ID'],
                'email' => $customer['EMAIL'],
                'name' => $customer['FIRST_NAME'] . ' ' . $customer['LAST_NAME'],
                'first_name' => $customer['FIRST_NAME'],
                'last_name' => $customer['LAST_NAME'],
                'phone' => $customer['PHONE'],
                'address' => $customer['ADDRESS_LINE1'],
                'postcode' => $customer['POSTCODE']
            ]
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Invalid email or password'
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