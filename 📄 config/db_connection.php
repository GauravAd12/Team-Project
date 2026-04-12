<?php
// ============================================
// ORACLE DATABASE CONNECTION
// ============================================

class OracleDB {
    private $connection;
    private $host = 'localhost';
    private $port = '1521';
    private $service = 'XE';
    private $username = 'ecommerce_user';
    private $password = 'your_password';
    
    public function __construct() {
        $this->connect();
    }
    
    private function connect() {
        $tns = "(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST={$this->host})(PORT={$this->port}))(CONNECT_DATA=(SERVICE_NAME={$this->service})))";
        
        try {
            $this->connection = oci_connect($this->username, $this->password, $tns, 'AL32UTF8');
            if (!$this->connection) {
                $error = oci_error();
                throw new Exception("Connection failed: " . $error['message']);
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Database connection failed']);
            exit;
        }
    }
    
    public function getConnection() {
        return $this->connection;
    }
    
    public function executeQuery($sql, $params = []) {
        $stmt = oci_parse($this->connection, $sql);
        foreach ($params as $key => $value) {
            oci_bind_by_name($stmt, $key, $params[$key]);
        }
        oci_execute($stmt);
        return $stmt;
    }
    
    public function fetchAll($stmt) {
        $results = [];
        while ($row = oci_fetch_assoc($stmt)) {
            $results[] = $row;
        }
        return $results;
    }
    
    public function fetchOne($stmt) {
        return oci_fetch_assoc($stmt);
    }
    
    public function close() {
        if ($this->connection) {
            oci_close($this->connection);
        }
    }
}

// Initialize database connection
$db = new OracleDB();
$conn = $db->getConnection();
?>