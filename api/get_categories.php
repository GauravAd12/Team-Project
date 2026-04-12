<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Mock categories data
$categories = [
    ['CATEGORY' => 'Vegetables'],
    ['CATEGORY' => 'Fruits'],
    ['CATEGORY' => 'Dairy'],
    ['CATEGORY' => 'Herbs'],
    ['CATEGORY' => 'Bakery'],
    ['CATEGORY' => 'Meat']
];

echo json_encode($categories);
?>