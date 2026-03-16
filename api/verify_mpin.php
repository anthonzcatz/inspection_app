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
$mpin = isset($data['mpin']) ? trim($data['mpin']) : '';

// Validate input
if (empty($inspector_id) || empty($mpin)) {
    echo json_encode(['ok' => false, 'error' => 'Inspector ID and MPIN are required']);
    exit;
}

// Validate MPIN format (4 digits)
if (!preg_match('/^\d{4}$/', $mpin)) {
    echo json_encode(['ok' => false, 'error' => 'MPIN must be 4 digits only']);
    exit;
}

// Verify MPIN for the specific inspector using bcrypt
$stmt = $pdo->prepare("SELECT inspector_id, mpin FROM ins_inspector WHERE inspector_id = ?");
$stmt->execute([$inspector_id]);
$inspector = $stmt->fetch();

if (!$inspector) {
    echo json_encode(['ok' => false, 'error' => 'Inspector not found']);
    exit;
}

// Verify MPIN using bcrypt
if (password_verify($mpin, $inspector['mpin'])) {
    echo json_encode(['ok' => true, 'message' => 'MPIN verified successfully']);
} else {
    echo json_encode(['ok' => false, 'error' => 'Incorrect MPIN']);
}

$stmt = null;
?>
