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

  // Query assigned units with vehicle details
  $sql = "SELECT 
            iu.iu_id,
            iu.inspector_id,
            iu.jny_unit_id,
            iu.date_assigned,
            iu.date_end,
            iu.status,
            jte.make as plate_number,
            jte.plateModel as vehicle_code,
            jte.model,
            jte.color,
            jte.trucksBtype,
            jte.engineNo,
            jte.chassisNo,
            jte.owner,
            jte.status as vehicle_status
          FROM ins_inspector_unit iu
          LEFT JOIN jny_truck_equipment jte ON iu.jny_unit_id = jte.id
          WHERE iu.inspector_id = :inspector_id 
          AND iu.status = 1
          ORDER BY iu.date_assigned DESC";
  
  $stmt = $pdo->prepare($sql);
  
  if (!$stmt) {
    json_response(['ok' => false, 'error' => 'PREPARE_FAILED', 'details' => 'Failed to prepare SQL statement'], 500);
  }
  
  $result = $stmt->execute([':inspector_id' => $inspector_id]);
  
  if (!$result) {
    json_response(['ok' => false, 'error' => 'EXECUTE_FAILED', 'details' => 'Failed to execute SQL statement'], 500);
  }
  
  $assigned_units = $stmt->fetchAll(PDO::FETCH_ASSOC);

  // Format the response
  json_response([
    'ok' => true,
    'assigned_units' => array_map(function($unit) {
      return [
        'assignment_id' => (int)$unit['iu_id'],
        'inspector_id' => (int)$unit['inspector_id'],
        'unit_id' => (int)$unit['jny_unit_id'],
        'plate_number' => $unit['plate_number'],
        'vehicle_code' => $unit['vehicle_code'],
        'model' => $unit['model'],
        'color' => $unit['color'],
        'truck_type' => $unit['trucksBtype'],
        'engine_number' => $unit['engineNo'],
        'chassis_number' => $unit['chassisNo'],
        'owner' => $unit['owner'],
        'vehicle_status' => $unit['vehicle_status'],
        'date_assigned' => $unit['date_assigned'],
        'date_end' => $unit['date_end'],
        'assignment_status' => (int)$unit['status'] === 1 ? 'active' : 'inactive'
      ];
    }, $assigned_units),
    'total_units' => count($assigned_units)
  ]);

} catch (Throwable $e) {
  error_log('Assigned units fetch error: ' . $e->getMessage());
  error_log('Assigned units fetch error trace: ' . $e->getTraceAsString());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
