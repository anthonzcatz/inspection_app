<?php
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../db.php';

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  json_response(['ok' => false, 'error' => 'METHOD_NOT_ALLOWED'], 405);
}

// Get parameters
$unit_id = isset($_GET['unit_id']) ? (int)$_GET['unit_id'] : 0;
$inspector_id = isset($_GET['inspector_id']) ? (int)$_GET['inspector_id'] : 0;

if ($unit_id === 0 || $inspector_id === 0) {
  json_response(['ok' => false, 'error' => 'MISSING_PARAMETERS'], 400);
}

try {
  // Check if database connection is available
  if (!isset($pdo)) {
    json_response(['ok' => false, 'error' => 'DB_CONNECTION_FAILED'], 500);
  }

  // Get the Daily report type ID
  $daily_report_sql = "SELECT rt_id FROM ins_report_type WHERE LOWER(name) = 'daily' LIMIT 1";
  $daily_report_stmt = $pdo->prepare($daily_report_sql);
  $daily_report_stmt->execute();
  $daily_rt_id = $daily_report_stmt->fetchColumn();

  if (!$daily_rt_id) {
    json_response(['ok' => false, 'error' => 'DAILY_REPORT_TYPE_NOT_FOUND'], 404);
  }

  // Check if there's already a daily inspection submitted today for this unit and inspector
  $check_sql = "
    SELECT COUNT(*) as submission_count
    FROM ins_inspection_header 
    WHERE jny_unit_id = :unit_id 
    AND inspector_id = :inspector_id 
    AND rt_id = :daily_rt_id
    AND DATE(submitted_at) = CURDATE()
  ";
  
  $check_stmt = $pdo->prepare($check_sql);
  $check_stmt->execute([
    ':unit_id' => $unit_id,
    ':inspector_id' => $inspector_id,
    ':daily_rt_id' => $daily_rt_id
  ]);
  
  $submission_count = $check_stmt->fetchColumn();
  $already_submitted = $submission_count > 0;

  // If already submitted, get the details of today's submission
  $submission_details = null;
  if ($already_submitted) {
    $details_sql = "
      SELECT insp_id, inspection_datetime, submitted_at, overall_status
      FROM ins_inspection_header 
      WHERE jny_unit_id = :unit_id 
      AND inspector_id = :inspector_id 
      AND rt_id = :daily_rt_id
      AND DATE(submitted_at) = CURDATE()
      ORDER BY submitted_at DESC
      LIMIT 1
    ";
    
    $details_stmt = $pdo->prepare($details_sql);
    $details_stmt->execute([
      ':unit_id' => $unit_id,
      ':inspector_id' => $inspector_id,
      ':daily_rt_id' => $daily_rt_id
    ]);
    
    $submission_details = $details_stmt->fetch(PDO::FETCH_ASSOC);
  }

  json_response([
    'ok' => true,
    'already_submitted' => $already_submitted,
    'submission_details' => $submission_details ? [
      'insp_id' => (int)$submission_details['insp_id'],
      'inspection_datetime' => $submission_details['inspection_datetime'],
      'submitted_at' => $submission_details['submitted_at'],
      'overall_status' => $submission_details['overall_status']
    ] : null
  ]);

} catch (PDOException $e) {
  error_log('Check daily submission error: ' . $e->getMessage());
  json_response(['ok' => false, 'error' => 'DATABASE_ERROR', 'details' => $e->getMessage()], 500);
} catch (Exception $e) {
  error_log('Check daily submission error: ' . $e->getMessage());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
?>
