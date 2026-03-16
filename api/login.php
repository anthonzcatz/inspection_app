<?php
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_response(['ok' => false, 'error' => 'METHOD_NOT_ALLOWED'], 405);
}

$body = read_json_body();
$username = isset($body['username']) ? trim((string)$body['username']) : '';
$password = isset($body['password']) ? (string)$body['password'] : '';
// $employee_no = isset($body['employee_no']) ? trim((string)$body['employee_no']) : '';

$mpin = isset($body['mpin']) ? (string)$body['mpin'] : '';

// Determine authentication method
$use_mpin = !empty($mpin);
$use_credentials = !empty($username) && !empty($password);

if (!$use_mpin && !$use_credentials) {
  json_response(['ok' => false, 'error' => 'MISSING_FIELDS'], 400);
}

// if ($username === '' || $password === '') {
//   json_response(['ok' => false, 'error' => 'MISSING_FIELDS'], 400);
// }

// if ($employee_no === '' || $mpin === '') {
//   json_response(['ok' => false, 'error' => 'MISSING_FIELDS'], 400);
// }

// if ($mpin === '') {
//   json_response(['ok' => false, 'error' => 'MISSING_FIELDS'], 400);
// }

try {
  // Query using ins_inspector table to get all inspectors (both active and inactive)
  $stmt = $pdo->prepare(
    'SELECT inspector_id, employee_no, full_name, email, username, password, mpin, role, status, created_at
     FROM ins_inspector'
  );
  $stmt->execute();
  $users = $stmt->fetchAll();

  $user = null;
  
  if ($use_mpin) {
    // MPIN authentication
    foreach ($users as $u) {
      $hash = (string)$u['mpin'];
      if (password_verify($mpin, $hash)) {
        $user = $u;
        break;
      }
    }
  } elseif ($use_credentials) {
    // Username/password authentication
    foreach ($users as $u) {
      if (strcasecmp($u['username'], $username) === 0) {
        $hash = (string)$u['password']; // Use password field for username/password authentication
        if (password_verify($password, $hash)) {
          $user = $u;
          break;
        }
      }
    }
  }

  if (!$user) {
    json_response(['ok' => false, 'error' => 'INVALID_CREDENTIALS'], 401);
  }

  // Check if user account is inactive
  if ((int)$user['status'] !== 1) {
    json_response(['ok' => false, 'error' => 'ACCOUNT_DISABLED'], 403);
  }

  // Update last_login timestamp
  $updateStmt = $pdo->prepare(
    'UPDATE ins_inspector SET last_login = NOW() WHERE inspector_id = ?'
  );
  $updateStmt->execute([$user['inspector_id']]);

  unset($user['mpin']);

  json_response([
    'ok' => true,
    'user' => [
      'inspector_id' => (int)$user['inspector_id'],
      'employee_no' => $user['employee_no'],
      'full_name' => $user['full_name'],
      'email' => $user['email'],
      'username' => $user['username'],
      'role' => $user['role'],
      'status' => (int)$user['status'],
      'created_at' => $user['created_at'],
      'last_login' => date('Y-m-d H:i:s') // Return current timestamp as last_login
    ]
  ]);
} catch (Throwable $e) {
  error_log('Login error: ' . $e->getMessage());
  error_log('Login error trace: ' . $e->getTraceAsString());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
