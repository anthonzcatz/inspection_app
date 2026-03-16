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

$inspector_id = isset($data['inspector_id']) ? trim($data['inspector_id']) : '';
$password = isset($data['password']) ? trim($data['password']) : '';

// Validate input
if (empty($inspector_id) || empty($password)) {
    echo json_encode(['ok' => false, 'error' => 'Inspector ID and password are required']);
    exit;
}

// Validate password format (allow any length during verification)
if (strlen($password) < 1) {
    echo json_encode(['ok' => false, 'error' => 'Password is required']);
    exit;
}

// Verify password for specific inspector using bcrypt
$stmt = $pdo->prepare("SELECT inspector_id, password FROM ins_inspector WHERE inspector_id = ?");
$stmt->execute([$inspector_id]);
$inspector = $stmt->fetch();

if (!$inspector) {
    echo json_encode(['ok' => false, 'error' => 'Inspector not found']);
    exit;
}

// Verify password using bcrypt
if (password_verify($password, $inspector['password'])) {
    echo json_encode(['ok' => true, 'message' => 'Password verified successfully']);
} else {
    echo json_encode(['ok' => false, 'error' => 'Incorrect password']);
}

$stmt = null;
?>
