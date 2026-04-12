<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$path = __DIR__ . '/products.json';
$products = [];
if (file_exists($path)) {
    $json = file_get_contents($path);
    $data = json_decode($json, true);
    $products = is_array($data) ? $data : [];
}

if (isset($_GET['category'])) {
    $category = $_GET['category'];
    $products = array_filter($products, function($product) use ($category) {
        return isset($product['CATEGORY']) && $product['CATEGORY'] === $category;
    });
}

echo json_encode(array_values($products));
?>