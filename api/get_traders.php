<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Mock traders data
$traders = [
    [
        'TRADER_ID' => 1,
        'TRADER_NAME' => 'Green Valley Farm',
        'LOCATION' => 'Cleckhudderfax',
        'DESCRIPTION' => 'Organic vegetables and fruits'
    ],
    [
        'TRADER_ID' => 2,
        'TRADER_NAME' => 'Orchard Hills',
        'LOCATION' => 'Cleckhudderfax',
        'DESCRIPTION' => 'Fresh apples and pears'
    ],
    [
        'TRADER_ID' => 3,
        'TRADER_NAME' => 'Heritage Gardens',
        'LOCATION' => 'Cleckhudderfax',
        'DESCRIPTION' => 'Leafy greens and herbs'
    ],
    [
        'TRADER_ID' => 4,
        'TRADER_NAME' => 'Dairy Lane',
        'LOCATION' => 'Cleckhudderfax',
        'DESCRIPTION' => 'Artisan cheeses and dairy'
    ],
    [
        'TRADER_ID' => 5,
        'TRADER_NAME' => 'Berry Patch',
        'LOCATION' => 'Cleckhudderfax',
        'DESCRIPTION' => 'Mixed berries and fruits'
    ],
    [
        'TRADER_ID' => 6,
        'TRADER_NAME' => 'Earth & Harvest',
        'LOCATION' => 'Cleckhudderfax',
        'DESCRIPTION' => 'Root vegetables and potatoes'
    ]
];

echo json_encode($traders);
?>