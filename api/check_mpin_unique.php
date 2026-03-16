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

$mpin = isset($data['mpin']) ? trim($data['mpin']) : '';
$inspector_id = isset($data['inspector_id']) ? trim($data['inspector_id']) : '';

// Validate input
if (empty($mpin)) {
    echo json_encode(['ok' => false, 'error' => 'MPIN is required']);
    exit;
}

// Validate MPIN format (4 digits)
if (!preg_match('/^\d{4}$/', $mpin)) {
    echo json_encode(['ok' => false, 'error' => 'MPIN must be 4 digits only']);
    exit;
}

// Check if MPIN is already used by another user (excluding current inspector)
// We need to fetch all other users and verify their MPIN hashes
$stmt = $pdo->prepare("SELECT inspector_id, mpin FROM ins_inspector WHERE inspector_id != ?");
$stmt->execute([$inspector_id]);
$inspectors = $stmt->fetchAll();

$mpin_taken = false;
foreach ($inspectors as $row) {
    // Verify if the entered MPIN matches any other user's stored hash
    if (password_verify($mpin, $row['mpin'])) {
        $mpin_taken = true;
        break;
    }
}

if (!$mpin_taken) {
    // MPIN is unique
    echo json_encode(['unique' => true, 'message' => 'MPIN is available']);
} else {
    // MPIN is already used by another user
    echo json_encode(['unique' => false, 'error' => 'This MPIN is already used by another user']);
}

$stmt = null;
?>
