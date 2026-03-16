<?php
require_once __DIR__ . '/db.php';
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

// Get POST data
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON data']);
    exit;
}

$inspector_id = isset($data['bio_id']) ? trim($data['bio_id']) : '';
$name = isset($data['name']) ? trim($data['name']) : '';
$email = isset($data['email']) ? trim($data['email']) : '';
$username = isset($data['username']) ? trim($data['username']) : '';
$gender = isset($data['gender']) ? trim($data['gender']) : '';

// Validate input
if (empty($inspector_id)) {
    echo json_encode(['ok' => false, 'error' => 'Inspector ID is required']);
    exit;
}

if (empty($name) || empty($email) || empty($username) || empty($gender)) {
    echo json_encode(['ok' => false, 'error' => 'All fields are required']);
    exit;
}

// Validate gender ENUM values
$allowedGenders = ['Male', 'Female', 'Other'];
if (!in_array($gender, $allowedGenders)) {
    echo json_encode(['ok' => false, 'error' => 'Invalid gender. Must be Male, Female, or Other']);
    exit;
}

// Validate email format
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['ok' => false, 'error' => 'Invalid email format']);
    exit;
}

// Update profile
$stmt = $pdo->prepare("UPDATE ins_inspector SET full_name = ?, email = ?, username = ?, gender = ? WHERE inspector_id = ?");
if ($stmt->execute([$name, $email, $username, $gender, $inspector_id])) {
    echo json_encode(['ok' => true, 'message' => 'Profile updated successfully']);
} else {
    echo json_encode(['ok' => false, 'error' => 'Failed to update profile']);
}

$stmt = null;
?>
