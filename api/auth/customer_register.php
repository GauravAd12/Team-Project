<?php
// ============================================
// CUSTOMER REGISTRATION API
// Handles new customer registration
// ============================================

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../config/db_connection.php';
require_once '../../config/session_config.php';

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode([
        'success' => false, 
        'message' => 'Invalid request data'
    ]);
    exit;
}

// Sanitize and validate inputs
$firstName = trim($data['first_name'] ?? '');
$lastName = trim($data['last_name'] ?? '');
$email = trim($data['email'] ?? '');
$phone = trim($data['phone'] ?? '');
$address = trim($data['address'] ?? '');
$postcode = trim($data['postcode'] ?? '');
$password = $data['password'] ?? '';
$confirmPassword = $data['confirm_password'] ?? '';

// Validation rules
$errors = [];

if (empty($firstName)) $errors[] = 'First name is required';
if (empty($lastName)) $errors[] = 'Last name is required';
if (empty($email)) $errors[] = 'Email is required';
if (empty($phone)) $errors[] = 'Phone number is required';
if (empty($address)) $errors[] = 'Address is required';
if (empty($password)) $errors[] = 'Password is required';

if (!empty($errors)) {
    echo json_encode([
        'success' => false,
        'message' => 'Validation failed',
        'errors' => $errors
    ]);
    exit;
}

// Email format validation
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        'success' => false,
        'message' => 'Invalid email format'
    ]);
    exit;
}

// Password validation
if (strlen($password) < 6) {
    echo json_encode([
        'success' => false,
        'message' => 'Password must be at least 6 characters'
    ]);
    exit;
}

if ($password !== $confirmPassword) {
    echo json_encode([
        'success' => false,
        'message' => 'Passwords do not match'
    ]);
    exit;
}

try {
    // Check if email already exists
    $checkSql = "SELECT COUNT(*) as count FROM customers WHERE email = :email";
    $checkStmt = oci_parse($conn, $checkSql);
    oci_bind_by_name($checkStmt, ':email', $email);
    oci_execute($checkStmt);
    $row = oci_fetch_assoc($checkStmt);
    
    if ($row['COUNT'] > 0) {
        echo json_encode([
            'success' => false,
            'message' => 'Email already registered. Please login or use a different email.'
        ]);
        exit;
    }
    
    // Hash password
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Generate email verification token
    $verificationToken = bin2hex(random_bytes(32));
    
    // Insert new customer
    $sql = "INSERT INTO customers (
                customer_id, 
                email, 
                password_hash, 
                first_name, 
                last_name, 
                phone, 
                address_line1, 
                postcode,
                verification_token,
                email_verified,
                registered_date
            ) VALUES (
                seq_customer_id.NEXTVAL, 
                :email, 
                :password_hash, 
                :first_name, 
                :last_name, 
                :phone, 
                :address, 
                :postcode,
                :verification_token,
                'N',
                SYSDATE
            ) RETURNING customer_id INTO :customer_id";
    
    $stmt = oci_parse($conn, $sql);
    oci_bind_by_name($stmt, ':email', $email);
    oci_bind_by_name($stmt, ':password_hash', $hashedPassword);
    oci_bind_by_name($stmt, ':first_name', $firstName);
    oci_bind_by_name($stmt, ':last_name', $lastName);
    oci_bind_by_name($stmt, ':phone', $phone);
    oci_bind_by_name($stmt, ':address', $address);
    oci_bind_by_name($stmt, ':postcode', $postcode);
    oci_bind_by_name($stmt, ':verification_token', $verificationToken);
    oci_bind_by_name($stmt, ':customer_id', $customerId, 32);
    
    if (oci_execute($stmt)) {
        // Send verification email (simulated for prototype)
        $verificationLink = "http://localhost/cleckhudderfax/api/auth/verify_email.php?token=" . $verificationToken;
        
        // Log for development
        error_log("Registration successful for: $email");
        error_log("Verification link: $verificationLink");
        
        echo json_encode([
            'success' => true,
            'message' => 'Registration successful! Please check your email to verify your account.',
            'customer_id' => $customerId,
            'verification_link' => $verificationLink // Only for development
        ]);
    } else {
        $error = oci_error($stmt);
        echo json_encode([
            'success' => false,
            'message' => 'Registration failed: ' . $error['message']
        ]);
    }
    
    oci_free_statement($stmt);
    oci_free_statement($checkStmt);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}

oci_close($conn);
?>