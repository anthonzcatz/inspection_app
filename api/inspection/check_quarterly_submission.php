<?php
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../db.php';

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  json_response(['ok' => false, 'error' => 'METHOD_NOT_ALLOWED'], 405);
}

// Get inspector_id and unit_id from query parameters
$inspector_id = isset($_GET['inspector_id']) ? (int)$_GET['inspector_id'] : 0;
$unit_id = isset($_GET['unit_id']) ? (int)$_GET['unit_id'] : 0;

if ($inspector_id === 0) {
  json_response(['ok' => false, 'error' => 'MISSING_INSPECTOR_ID'], 400);
}

if ($unit_id === 0) {
  json_response(['ok' => false, 'error' => 'MISSING_UNIT_ID'], 400);
}

try {
  // Check if database connection is available
  if (!isset($pdo)) {
    json_response(['ok' => false, 'error' => 'DB_CONNECTION_FAILED'], 500);
  }

  // Get current quarter start and end dates
  $current_year = date('Y');
  $current_month = date('n');
  $current_quarter = ceil($current_month / 3);
  
  // Calculate quarter start and end dates
  $quarter_start_month = (($current_quarter - 1) * 3) + 1;
  $quarter_start_date = date('Y-m-d', strtotime("$current_year-$quarter_start_month-01"));
  $quarter_end_month = $current_quarter * 3;
  $quarter_end_date = date('Y-m-t', strtotime("$current_year-$quarter_end_month-01"));

  // Check if quarterly inspection (rt_id = 4) already exists for this inspector and unit in current quarter
  $check_sql = "SELECT 
                  insp_id,
                  inspection_datetime,
                  submitted_at,
                  overall_status,
                  review_status
                FROM ins_inspection_header 
                WHERE inspector_id = :inspector_id 
                AND jny_unit_id = :unit_id 
                AND rt_id = 4
                AND DATE(inspection_datetime) BETWEEN :quarter_start AND :quarter_end
                ORDER BY submitted_at DESC
                LIMIT 1";
  
  $stmt = $pdo->prepare($check_sql);
  $stmt->execute([
    ':inspector_id' => $inspector_id,
    ':unit_id' => $unit_id,
    ':quarter_start' => $quarter_start_date,
    ':quarter_end' => $quarter_end_date
  ]);
  
  $existing_inspection = $stmt->fetch(PDO::FETCH_ASSOC);
  
  if ($existing_inspection) {
    // Quarterly inspection already exists
    json_response([
      'ok' => true,
      'already_submitted' => true,
      'submission_details' => [
        'insp_id' => (int)$existing_inspection['insp_id'],
        'inspection_datetime' => $existing_inspection['inspection_datetime'],
        'submitted_at' => $existing_inspection['submitted_at'],
        'overall_status' => $existing_inspection['overall_status'],
        'review_status' => $existing_inspection['review_status'],
        'quarter_start' => $quarter_start_date,
        'quarter_end' => $quarter_end_date,
        'current_quarter' => $current_quarter,
        'current_year' => $current_year
      ],
      'message' => 'Quarterly inspection already submitted for this quarter'
    ]);
  } else {
    // No quarterly inspection found for current quarter
    json_response([
      'ok' => true,
      'already_submitted' => false,
      'quarter_info' => [
        'quarter_start' => $quarter_start_date,
        'quarter_end' => $quarter_end_date,
        'current_quarter' => $current_quarter,
        'current_year' => $current_year
      ],
      'message' => 'No quarterly inspection found for current quarter'
    ]);
  }

} catch (Throwable $e) {
  error_log('Quarterly submission check error: ' . $e->getMessage());
  error_log('Quarterly submission check error trace: ' . $e->getTraceAsString());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
