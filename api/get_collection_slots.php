<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$today = date('Y-m-d');
$tomorrow = date('Y-m-d', strtotime('+1 day'));
$dayAfter = date('Y-m-d', strtotime('+2 days'));

$slots = [
    [
        'SLOT_ID' => 1,
        'SLOT_DAY' => date('l, j M Y', strtotime($today)),
        'COLLECTION_DATE' => $today,
        'SLOT_TIME' => '10:00-13:00',
        'IS_AVAILABLE' => 'Y',
        'CURRENT_ORDERS' => 8
    ],
    [
        'SLOT_ID' => 2,
        'SLOT_DAY' => date('l, j M Y', strtotime($today)),
        'COLLECTION_DATE' => $today,
        'SLOT_TIME' => '13:00-16:00',
        'IS_AVAILABLE' => 'Y',
        'CURRENT_ORDERS' => 14
    ],
    [
        'SLOT_ID' => 3,
        'SLOT_DAY' => date('l, j M Y', strtotime($today)),
        'COLLECTION_DATE' => $today,
        'SLOT_TIME' => '16:00-19:00',
        'IS_AVAILABLE' => 'N',
        'CURRENT_ORDERS' => 20
    ],
    [
        'SLOT_ID' => 4,
        'SLOT_DAY' => date('l, j M Y', strtotime($tomorrow)),
        'COLLECTION_DATE' => $tomorrow,
        'SLOT_TIME' => '10:00-13:00',
        'IS_AVAILABLE' => 'Y',
        'CURRENT_ORDERS' => 5
    ],
    [
        'SLOT_ID' => 5,
        'SLOT_DAY' => date('l, j M Y', strtotime($tomorrow)),
        'COLLECTION_DATE' => $tomorrow,
        'SLOT_TIME' => '13:00-16:00',
        'IS_AVAILABLE' => 'Y',
        'CURRENT_ORDERS' => 7
    ],
    [
        'SLOT_ID' => 6,
        'SLOT_DAY' => date('l, j M Y', strtotime($dayAfter)),
        'COLLECTION_DATE' => $dayAfter,
        'SLOT_TIME' => '10:00-13:00',
        'IS_AVAILABLE' => 'Y',
        'CURRENT_ORDERS' => 2
    ]
];

echo json_encode($slots);
