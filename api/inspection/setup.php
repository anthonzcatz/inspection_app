<?php
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../db.php';

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  json_response(['ok' => false, 'error' => 'METHOD_NOT_ALLOWED'], 405);
}

// Get parameters
$unit_id = isset($_GET['unit_id']) ? (int)$_GET['unit_id'] : 0;
$rt_id = isset($_GET['rt_id']) ? (int)$_GET['rt_id'] : 0;

if ($unit_id === 0) {
  json_response(['ok' => false, 'error' => 'MISSING_UNIT_ID'], 400);
}

try {
  // Check if database connection is available
  if (!isset($pdo)) {
    json_response(['ok' => false, 'error' => 'DB_CONNECTION_FAILED'], 500);
  }

  // Get report types
  $report_types_sql = "SELECT rt_id, name, description FROM ins_report_type ORDER BY rt_id";
  try {
    $report_types_stmt = $pdo->query($report_types_sql);
    $report_types = $report_types_stmt->fetchAll(PDO::FETCH_ASSOC);
  } catch (PDOException $e) {
    error_log("Report types query failed: " . $e->getMessage());
    $report_types = [];
  }

  // Get inspection items based on report type
  if ($rt_id > 0) {
    // Get report type name to determine which flag to use
    $report_type_sql = "SELECT name FROM ins_report_type WHERE rt_id = :rt_id LIMIT 1";
    $report_type_stmt = $pdo->prepare($report_type_sql);
    $report_type_stmt->execute([':rt_id' => $rt_id]);
    $report_type = $report_type_stmt->fetchColumn();
    
    // Build WHERE clause based on report type
    $where_clause = "";
    if (stripos(strtolower($report_type), 'daily') !== false) {
      $where_clause = "ii.is_daily = 1";
    } elseif (stripos(strtolower($report_type), 'weekly') !== false) {
      $where_clause = "ii.is_weekly = 1";
    } elseif (stripos(strtolower($report_type), 'monthly') !== false) {
      $where_clause = "ii.is_monthly = 1";
    } elseif (stripos(strtolower($report_type), 'quarterly') !== false) {
      $where_clause = "ii.is_quarterly = 1";
    } else {
      $where_clause = "ii.status = 1"; // Default to active items
    }
    
    $items_sql = "SELECT 
                  ii.item_id,
                  ii.item_code,
                  ii.item_name,
                  ii.description,
                  uc.ucl_id,
                  uc.is_required,
                  uc.sort_order,
                  'General' as category
                FROM ins_unit_checklist uc
                INNER JOIN ins_inspection_item ii ON uc.item_id = ii.item_id
                WHERE uc.jny_unit_id = :unit_id
                AND $where_clause
                ORDER BY uc.sort_order, ii.item_name";
    
    $items_stmt = $pdo->prepare($items_sql);
    try {
      $items_stmt->execute([':unit_id' => $unit_id]);
      $items = $items_stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
      error_log("Inspection items query failed: " . $e->getMessage());
      $items = [];
    }
  } else {
    $items = [];
  }

  // Get unit information
  $unit_sql = "SELECT 
                jte.id,
                jte.make as plate_number,
                jte.plateModel as vehicle_code,
                jte.model,
                jte.color,
                jte.trucksBtype,
                jte.owner
              FROM jny_truck_equipment jte
              WHERE jte.id = :unit_id
              LIMIT 1";
  
  $unit_stmt = $pdo->prepare($unit_sql);
  try {
    $unit_stmt->execute([':unit_id' => $unit_id]);
    $unit = $unit_stmt->fetch(PDO::FETCH_ASSOC);
  } catch (PDOException $e) {
    error_log("Unit query failed: " . $e->getMessage());
    json_response(['ok' => false, 'error' => 'UNIT_QUERY_FAILED', 'details' => $e->getMessage()], 500);
  }

  if (!$unit) {
    json_response(['ok' => false, 'error' => 'UNIT_NOT_FOUND'], 404);
  }

  json_response([
    'ok' => true,
    'unit' => [
      'id' => (int)$unit['id'],
      'plate_number' => $unit['plate_number'],
      'vehicle_code' => $unit['vehicle_code'],
      'model' => $unit['model'],
      'color' => $unit['color'],
      'truck_type' => $unit['trucksBtype'],
      'owner' => $unit['owner']
    ],
    'report_types' => array_map(function($type) {
      return [
        'rt_id' => (int)$type['rt_id'],
        'name' => $type['name'],
        'description' => $type['description']
      ];
    }, $report_types),
    'checklist_items' => array_map(function($item) {
      return [
        'ucl_id' => (int)$item['ucl_id'],
        'item_id' => (int)$item['item_id'],
        'item_code' => $item['item_code'],
        'item_name' => $item['item_name'],
        'category' => $item['category'],
        'is_required' => (int)$item['is_required'] === 1,
        'sort_order' => (int)$item['sort_order']
      ];
    }, $items)
  ]);

} catch (Throwable $e) {
  error_log('Inspection setup error: ' . $e->getMessage());
  error_log('Inspection setup error trace: ' . $e->getTraceAsString());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
