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
$old_mpin = isset($data['old_mpin']) ? trim($data['old_mpin']) : '';
$new_mpin = isset($data['new_mpin']) ? trim($data['new_mpin']) : '';

// Validate input
if (empty($inspector_id) || empty($old_mpin) || empty($new_mpin)) {
    echo json_encode(['ok' => false, 'error' => 'All fields are required']);
    exit;
}

// Validate MPIN format (4 digits)
if (!preg_match('/^\d{4}$/', $old_mpin) || !preg_match('/^\d{4}$/', $new_mpin)) {
    echo json_encode(['ok' => false, 'error' => 'MPIN must be 4 digits only']);
    exit;
}

// Check if inspector exists and verify old MPIN
$stmt = $pdo->prepare("SELECT inspector_id, mpin FROM ins_inspector WHERE inspector_id = ?");
$stmt->execute([$inspector_id]);
$inspector = $stmt->fetch();

if (!$inspector) {
    echo json_encode(['ok' => false, 'error' => 'Inspector not found']);
    exit;
}

// Verify old MPIN using bcrypt
if (!password_verify($old_mpin, $inspector['mpin'])) {
    echo json_encode(['ok' => false, 'error' => 'Current MPIN is incorrect']);
    exit;
}

// Check if new MPIN is same as old
if (password_verify($new_mpin, $inspector['mpin'])) {
    echo json_encode(['ok' => false, 'error' => 'New MPIN must be different from current MPIN']);
    exit;
}

// Hash new MPIN using bcrypt
$hashed_mpin = password_hash($new_mpin, PASSWORD_BCRYPT);

// Update MPIN
$update_stmt = $pdo->prepare("UPDATE ins_inspector SET mpin = ? WHERE inspector_id = ?");
if ($update_stmt->execute([$hashed_mpin, $inspector_id])) {
    echo json_encode(['ok' => true, 'message' => 'MPIN changed successfully']);
} else {
    echo json_encode(['ok' => false, 'error' => 'Failed to update MPIN']);
}

$stmt = null;
$update_stmt = null;
?>
