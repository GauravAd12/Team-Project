<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../📄 config/session_config.php';

function loadProducts() {
    $path = __DIR__ . '/products.json';
    if (!file_exists($path)) {
        return [];
    }
    $json = file_get_contents($path);
    $products = json_decode($json, true);
    return is_array($products) ? $products : [];
}

function saveProducts(array $products) {
    $path = __DIR__ . '/products.json';
    file_put_contents($path, json_encode(array_values($products), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

function getRequestBody() {
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$products = loadProducts();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['product_id']) && is_numeric($_GET['product_id'])) {
        $product_id = (int)$_GET['product_id'];
        $products = array_filter($products, function($product) use ($product_id) {
            return isset($product['PRODUCT_ID']) && $product['PRODUCT_ID'] === $product_id;
        });
    } elseif (isset($_GET['trader_id']) && is_numeric($_GET['trader_id'])) {
        $trader_id = (int)$_GET['trader_id'];
        $products = array_filter($products, function($product) use ($trader_id) {
            return isset($product['TRADER_ID']) && $product['TRADER_ID'] === $trader_id;
        });
    }
    echo json_encode(array_values($products));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!isTraderLoggedIn() && !isAdminLoggedIn()) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Authentication required']);
        exit;
    }

    $data = getRequestBody();
    $name = trim($data['PRODUCT_NAME'] ?? '');
    $price = isset($data['PRICE']) ? floatval($data['PRICE']) : null;
    $category = trim($data['CATEGORY'] ?? '');
    $traderId = isTraderLoggedIn() ? $_SESSION['trader_id'] : intval($data['TRADER_ID'] ?? 0);

    if ($name === '' || $price === null || $category === '' || $traderId <= 0) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Required fields are missing']);
        exit;
    }

    $maxId = 0;
    foreach ($products as $p) {
        if (isset($p['PRODUCT_ID']) && $p['PRODUCT_ID'] > $maxId) {
            $maxId = $p['PRODUCT_ID'];
        }
    }

    $newProduct = [
        'PRODUCT_ID' => $maxId + 1,
        'PRODUCT_NAME' => $name,
        'DESCRIPTION' => trim($data['DESCRIPTION'] ?? ''),
        'PRICE' => $price,
        'QUANTITY_PER_ITEM' => trim($data['QUANTITY_PER_ITEM'] ?? ''),
        'TRADER_ID' => $traderId,
        'TRADER_NAME' => trim($data['TRADER_NAME'] ?? ''),
        'CATEGORY' => $category,
        'MIN_ORDER' => isset($data['MIN_ORDER']) ? intval($data['MIN_ORDER']) : 1,
        'MAX_ORDER' => isset($data['MAX_ORDER']) ? intval($data['MAX_ORDER']) : 99,
        'ALLERGY_INFO' => $data['ALLERGY_INFO'] ?? null
    ];

    $products[] = $newProduct;
    saveProducts($products);

    echo json_encode(['success' => true, 'message' => 'Product created', 'product' => $newProduct]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    if (!isTraderLoggedIn() && !isAdminLoggedIn()) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Authentication required']);
        exit;
    }

    $data = getRequestBody();
    $productId = isset($data['PRODUCT_ID']) ? intval($data['PRODUCT_ID']) : 0;
    if ($productId <= 0) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Product ID is required']);
        exit;
    }

    $updated = false;
    foreach ($products as &$product) {
        if (isset($product['PRODUCT_ID']) && $product['PRODUCT_ID'] === $productId) {
            if (isTraderLoggedIn() && $product['TRADER_ID'] !== $_SESSION['trader_id']) {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'You can only update your own products']);
                exit;
            }

            foreach (['PRODUCT_NAME', 'DESCRIPTION', 'PRICE', 'QUANTITY_PER_ITEM', 'CATEGORY', 'MIN_ORDER', 'MAX_ORDER', 'ALLERGY_INFO'] as $field) {
                if (array_key_exists($field, $data)) {
                    $product[$field] = $data[$field];
                }
            }

            if (isAdminLoggedIn() && isset($data['TRADER_ID']) && intval($data['TRADER_ID']) > 0) {
                $product['TRADER_ID'] = intval($data['TRADER_ID']);
            }

            $updated = true;
            break;
        }
    }
    unset($product);

    if (!$updated) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Product not found']);
        exit;
    }

    saveProducts($products);
    echo json_encode(['success' => true, 'message' => 'Product updated']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    requireAuth('admin');

    if (!isset($_GET['product_id']) || !is_numeric($_GET['product_id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'product_id is required']);
        exit;
    }

    $productId = intval($_GET['product_id']);
    $originalCount = count($products);
    $products = array_filter($products, function($product) use ($productId) {
        return !(isset($product['PRODUCT_ID']) && $product['PRODUCT_ID'] === $productId);
    });

    if (count($products) === $originalCount) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Product not found']);
        exit;
    }

    saveProducts($products);
    echo json_encode(['success' => true, 'message' => 'Product deleted']);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed']);
?>