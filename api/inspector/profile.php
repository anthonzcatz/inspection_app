<?php
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../db.php';

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  json_response(['ok' => false, 'error' => 'METHOD_NOT_ALLOWED'], 405);
}

// Get inspector_id from query parameter
$inspector_id = isset($_GET['inspector_id']) ? (int)$_GET['inspector_id'] : 0;

if ($inspector_id === 0) {
  json_response(['ok' => false, 'error' => 'MISSING_INSPECTOR_ID'], 400);
}

try {
  // Check if database connection is available
  if (!isset($pdo)) {
    json_response(['ok' => false, 'error' => 'DB_CONNECTION_FAILED'], 500);
  }

  // Get inspector data
  $inspector_sql = "SELECT 
                    inspector_id,
                    employee_no,
                    full_name,
                    email,
                    username,
                    role,
                    gender,
                    status,
                    image_path,
                    created_at
                  FROM ins_inspector 
                  WHERE inspector_id = :inspector_id 
                  LIMIT 1";
  
  $inspector_stmt = $pdo->prepare($inspector_sql);
  $inspector_stmt->execute([':inspector_id' => $inspector_id]);
  $inspector = $inspector_stmt->fetch(PDO::FETCH_ASSOC);

  if (!$inspector) {
    json_response(['ok' => false, 'error' => 'INSPECTOR_NOT_FOUND'], 404);
  }

  json_response([
    'ok' => true,
    'inspector' => [
      'inspector_id' => (int)$inspector['inspector_id'],
      'employee_no' => $inspector['employee_no'],
      'full_name' => $inspector['full_name'],
      'email' => $inspector['email'],
      'username' => $inspector['username'],
      'role' => $inspector['role'],
      'gender' => $inspector['gender'],
      'status' => (int)$inspector['status'],
      'image_path' => $inspector['image_path'],
      'created_at' => $inspector['created_at']
    ]
  ]);

} catch (Throwable $e) {
  error_log('Inspector profile error: ' . $e->getMessage());
  error_log('Inspector profile error trace: ' . $e->getTraceAsString());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
?>
