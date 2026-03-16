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
$old_password = isset($data['old_password']) ? trim($data['old_password']) : '';
$new_password = isset($data['new_password']) ? trim($data['new_password']) : '';

// Validate input
if (empty($inspector_id) || empty($old_password) || empty($new_password)) {
    echo json_encode(['ok' => false, 'error' => 'All fields are required']);
    exit;
}

// Validate password length
if (strlen($new_password) < 6) {
    echo json_encode(['ok' => false, 'error' => 'Password must be at least 6 characters long']);
    exit;
}

// Check if inspector exists and verify old password
$stmt = $pdo->prepare("SELECT inspector_id, password FROM ins_inspector WHERE inspector_id = ?");
$stmt->execute([$inspector_id]);
$inspector = $stmt->fetch();

if (!$inspector) {
    echo json_encode(['ok' => false, 'error' => 'Inspector not found']);
    exit;
}

// Verify old password
if (!password_verify($old_password, $inspector['password'])) {
    echo json_encode(['ok' => false, 'error' => 'Current password is incorrect']);
    exit;
}

// Check if new password is same as old
if (password_verify($new_password, $inspector['password'])) {
    echo json_encode(['ok' => false, 'error' => 'New password must be different from current password']);
    exit;
}

// Hash new password using bcrypt
$hashed_password = password_hash($new_password, PASSWORD_BCRYPT);

// Update password
$update_stmt = $pdo->prepare("UPDATE ins_inspector SET password = ? WHERE inspector_id = ?");
if ($update_stmt->execute([$hashed_password, $inspector_id])) {
    echo json_encode(['ok' => true, 'message' => 'Password changed successfully']);
} else {
    echo json_encode(['ok' => false, 'error' => 'Failed to update password']);
}

$stmt = null;
$update_stmt = null;
?>
