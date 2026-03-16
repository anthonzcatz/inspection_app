<?php
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../db.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_response(['ok' => false, 'error' => 'METHOD_NOT_ALLOWED'], 405);
}

// Get JSON input
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
  json_response(['ok' => false, 'error' => 'INVALID_JSON'], 400);
}

// Validate required fields
$required_fields = ['inspector_id', 'unit_id', 'rt_id', 'items'];
foreach ($required_fields as $field) {
  if (!isset($input[$field]) || empty($input[$field])) {
    json_response(['ok' => false, 'error' => "MISSING_FIELD: $field"], 400);
  }
}

$inspector_id = (int)$input['inspector_id'];
$unit_id = (int)$input['unit_id'];
$rt_id = (int)$input['rt_id'];
$driver_name = isset($input['driver_name']) ? trim($input['driver_name']) : null;
$odometer = isset($input['odometer']) ? (int)$input['odometer'] : null;
$location = isset($input['location']) ? trim($input['location']) : null;
$remarks = isset($input['remarks']) ? trim($input['remarks']) : null;
$items = $input['items'];

if (!is_array($items) || empty($items)) {
  json_response(['ok' => false, 'error' => 'INVALID_ITEMS'], 400);
}

try {
  // Check if database connection is available
  if (!isset($pdo)) {
    json_response(['ok' => false, 'error' => 'DB_CONNECTION_FAILED'], 500);
  }

  // Start transaction
  $pdo->beginTransaction();

  // Calculate overall status based on items - matching frontend logic
  $overall_status = 'good';
  $has_damaged = false;
  $has_for_repair = false;
  $has_fair = false;
  $missing_count = 0;
  $total_count = count($items);
  $present_count = 0;
  
  foreach ($items as $item) {
    $is_present = isset($item['is_present']) ? (int)$item['is_present'] : 1;
    
    if (!$is_present) {
      $missing_count++;
      continue;
    }
    
    $present_count++;
    
    if (isset($item['condition_status'])) {
      $condition = strtolower($item['condition_status']);
      if ($condition === 'damaged') {
        $has_damaged = true;
      } elseif ($condition === 'for_repair') {
        $has_for_repair = true;
      } elseif ($condition === 'fair') {
        $has_fair = true;
      }
    }
  }
  
  $all_missing = ($present_count === 0);
  $missing_ratio = $total_count > 0 ? $missing_count / $total_count : 0;
  
  // Determine overall status with proper priority hierarchy
  if ($all_missing) {
    // All items are missing - treat as for_repair (needs attention)
    $overall_status = 'for_repair';
  } elseif ($has_damaged) {
    // Any damaged items - not roadworthy
    $overall_status = 'not_roadworthy';
  } elseif ($has_for_repair) {
    // Any for_repair conditions
    $overall_status = 'for_repair';
  } elseif ($missing_count > 0) {
    // Any missing items with no damaged/for_repair
    if ($missing_ratio > 0.3) {
      // More than 30% missing items
      $overall_status = 'for_repair';
    } else {
      // Few missing items but some fair items possible
      $overall_status = $has_fair ? 'fair' : 'good';
    }
  } elseif ($has_fair) {
    // Any fair items with no missing/damaged/for_repair
    $overall_status = 'fair';
  } else {
    // All good items
    $overall_status = 'good';
  }

  // Insert inspection header
  $header_sql = "
    INSERT INTO ins_inspection_header (
      inspector_id, jny_unit_id, rt_id, driver_name, inspection_datetime, 
      odometer, location, overall_status, remarks, submitted_at
    ) VALUES (
      :inspector_id, :unit_id, :rt_id, :driver_name, NOW(),
      :odometer, :location, :overall_status, :remarks, NOW()
    )
  ";
  
  $header_stmt = $pdo->prepare($header_sql);
  $header_stmt->execute([
    ':inspector_id' => $inspector_id,
    ':unit_id' => $unit_id,
    ':rt_id' => $rt_id,
    ':driver_name' => $driver_name,
    ':odometer' => $odometer,
    ':location' => $location,
    ':overall_status' => $overall_status,
    ':remarks' => $remarks
  ]);

  $insp_id = $pdo->lastInsertId();

  // Insert inspection details
  $detail_sql = "
    INSERT INTO ins_inspection_detail (
      insp_id, item_id, is_present, condition_status, remarks, photo_path
    ) VALUES (
      :insp_id, :item_id, :is_present, :condition_status, :remarks, :photo_path
    )
  ";
  
  $detail_stmt = $pdo->prepare($detail_sql);
  
  foreach ($items as $item) {
    $is_present = isset($item['is_present']) ? (int)$item['is_present'] : 1;
    $condition_status = 'good';
    
    // If item is not present, set condition_status to 'missing'
    if ($is_present === 0) {
      $condition_status = 'missing';
    } else {
      // If item is present, use the provided condition_status or default to 'good'
      $condition_status = isset($item['condition_status']) ? $item['condition_status'] : 'good';
    }
    
    $detail_stmt->execute([
      ':insp_id' => $insp_id,
      ':item_id' => (int)$item['item_id'],
      ':is_present' => $is_present,
      ':condition_status' => $condition_status,
      ':remarks' => isset($item['remarks']) ? $item['remarks'] : null,
      ':photo_path' => isset($item['photo_path']) ? $item['photo_path'] : null
    ]);
  }

  // Insert findings if provided
  if (isset($input['findings']) && is_array($input['findings'])) {
    $finding_sql = "
      INSERT INTO ins_inspection_finding (
        insp_id, detail_id, finding_type, description, priority, created_at
      ) VALUES (
        :insp_id, :detail_id, :finding_type, :description, :priority, NOW()
      )
    ";
    
    $finding_stmt = $pdo->prepare($finding_sql);
    
    foreach ($input['findings'] as $finding) {
      // Get detail_id for this item
      $detail_id_sql = "SELECT detail_id FROM ins_inspection_detail 
                        WHERE insp_id = :insp_id AND item_id = :item_id LIMIT 1";
      $detail_id_stmt = $pdo->prepare($detail_id_sql);
      $detail_id_stmt->execute([
        ':insp_id' => $insp_id,
        ':item_id' => (int)$finding['item_id']
      ]);
      $detail_id = $detail_id_stmt->fetchColumn();
      
      $finding_stmt->execute([
        ':insp_id' => $insp_id,
        ':detail_id' => $detail_id ?: null,
        ':finding_type' => $finding['finding_type'],
        ':description' => $finding['description'],
        ':priority' => isset($finding['priority']) ? $finding['priority'] : 'medium'
      ]);
    }
  }

  // Insert attachments if provided
  if (isset($input['attachments']) && is_array($input['attachments'])) {
    $attachment_sql = "
      INSERT INTO ins_attachment (
        insp_id, image_path, file_name, file_size, mime_type, description, uploaded_at, uploaded_by
      ) VALUES (
        :insp_id, :image_path, :file_name, :file_size, :mime_type, :description, NOW(), :uploaded_by
      )
    ";
    
    $attachment_stmt = $pdo->prepare($attachment_sql);
    
    foreach ($input['attachments'] as $attachment) {
      $attachment_stmt->execute([
        ':insp_id' => $insp_id,
        ':image_path' => $attachment['image_path'],
        ':file_name' => $attachment['file_name'],
        ':file_size' => $attachment['file_size'],
        ':mime_type' => $attachment['mime_type'],
        ':description' => $attachment['description'],
        ':uploaded_by' => $inspector_id
      ]);
    }
  }

  // Commit transaction
  $pdo->commit();

  json_response([
    'ok' => true,
    'message' => 'Inspection submitted successfully',
    'insp_id' => (int)$insp_id
  ]);

} catch (PDOException $e) {
  // Rollback transaction on error
  if (isset($pdo) && $pdo->inTransaction()) {
    $pdo->rollBack();
  }
  
  error_log("Inspection submission failed: " . $e->getMessage());
  json_response(['ok' => false, 'error' => 'DATABASE_ERROR'], 500);
} catch (Exception $e) {
  error_log("Inspection submission error: " . $e->getMessage());
  json_response(['ok' => false, 'error' => 'INTERNAL_ERROR'], 500);
}
?>
