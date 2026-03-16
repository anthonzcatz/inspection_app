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

  // Query assigned inspections with vehicle details
  $sql = "SELECT 
            ih.insp_id,
            ih.inspector_id,
            ih.jny_unit_id,
            jte.make as plate_number,
            jte.plateModel as vehicle_code,
            ih.inspection_datetime,
            ih.location,
            ih.overall_status,
            ih.review_status,
            ih.submitted_at,
            ih.reviewed_at,
            reviewer.full_name as reviewed_by
          FROM ins_inspection_header ih
          LEFT JOIN jny_truck_equipment jte ON ih.jny_unit_id = jte.id
          LEFT JOIN ins_inspector reviewer ON ih.reviewed_by = reviewer.inspector_id
          WHERE ih.inspector_id = :inspector_id 
          ORDER BY ih.inspection_datetime DESC";
  
  $stmt = $pdo->prepare($sql);
  
  if (!$stmt) {
    json_response(['ok' => false, 'error' => 'PREPARE_FAILED', 'details' => 'Failed to prepare SQL statement'], 500);
  }
  
  $result = $stmt->execute([':inspector_id' => $inspector_id]);
  
  if (!$result) {
    json_response(['ok' => false, 'error' => 'EXECUTE_FAILED', 'details' => 'Failed to execute SQL statement'], 500);
  }
  
  $assigned_inspections = $stmt->fetchAll(PDO::FETCH_ASSOC);

  // Format the response
  json_response([
    'ok' => true,
    'assigned_inspections' => array_map(function($inspection) {
      return [
        'insp_id' => (int)$inspection['insp_id'],
        'inspector_id' => (int)$inspection['inspector_id'],
        'jny_unit_id' => (int)$inspection['jny_unit_id'],
        'plate_number' => $inspection['plate_number'],
        'vehicle_code' => $inspection['vehicle_code'],
        'inspection_datetime' => $inspection['inspection_datetime'],
        'location' => $inspection['location'],
        'overall_status' => $inspection['overall_status'],
        'review_status' => $inspection['review_status'],
        'submitted_at' => $inspection['submitted_at'],
        'reviewed_at' => $inspection['reviewed_at'],
        'reviewed_by' => $inspection['reviewed_by']
      ];
    }, $assigned_inspections),
    'total_inspections' => count($assigned_inspections)
  ]);

} catch (Throwable $e) {
  error_log('Assigned inspections fetch error: ' . $e->getMessage());
  error_log('Assigned inspections fetch error trace: ' . $e->getTraceAsString());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
