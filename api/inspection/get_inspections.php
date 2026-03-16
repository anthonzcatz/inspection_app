<?php
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../db.php';

try {
    // Get parameters
    $unit_id = isset($_GET['unit_id']) ? (int)$_GET['unit_id'] : null;
    $inspector_id = isset($_GET['inspector_id']) ? (int)$_GET['inspector_id'] : null;
    
    // Build base query
    $sql = "
        SELECT 
            ih.*,
            ii.full_name as inspector_name,
            jte.plateModel as unit_name,
            rt.name as report_type,
            (
                SELECT COUNT(*) 
                FROM ins_inspection_detail idd
                INNER JOIN ins_unit_checklist ucl ON idd.item_id = ucl.item_id 
                    AND idd.insp_id = ih.insp_id 
                    AND ucl.jny_unit_id = ih.jny_unit_id
                WHERE ucl.is_required = 1 AND idd.is_present = 1
            ) as required_checked,
            (
                SELECT COUNT(*) 
                FROM ins_inspection_detail idd
                INNER JOIN ins_unit_checklist ucl ON idd.item_id = ucl.item_id 
                    AND idd.insp_id = ih.insp_id 
                    AND ucl.jny_unit_id = ih.jny_unit_id
                WHERE ucl.is_required = 1
            ) as required_total
        FROM ins_inspection_header ih
        LEFT JOIN ins_inspector ii ON ih.inspector_id = ii.inspector_id
        LEFT JOIN jny_truck_equipment jte ON ih.jny_unit_id = jte.id
        LEFT JOIN ins_report_type rt ON ih.rt_id = rt.rt_id
    ";
    
    // Build WHERE clause
    $where_conditions = [];
    if ($unit_id) {
        $where_conditions[] = "ih.jny_unit_id = :unit_id";
    }
    if ($inspector_id) {
        $where_conditions[] = "ih.inspector_id = :inspector_id";
    }
    
    if (!empty($where_conditions)) {
        $sql .= " WHERE " . implode(' AND ', $where_conditions);
    }
    
    $sql .= " ORDER BY ih.submitted_at DESC";
    
    $stmt = $pdo->prepare($sql);
    
    // Bind parameters if needed
    if ($unit_id) {
        $stmt->bindParam(':unit_id', $unit_id, PDO::PARAM_INT);
    }
    if ($inspector_id) {
        $stmt->bindParam(':inspector_id', $inspector_id, PDO::PARAM_INT);
    }
    
    $stmt->execute();
    $inspections = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Format the data
    $formatted_inspections = [];
    foreach ($inspections as $inspection) {
        $required_checked = (int)$inspection['required_checked'];
        $required_total = (int)$inspection['required_total'];
        $required_percentage = $required_total > 0 ? round(($required_checked / $required_total) * 100, 1) : 0;
        
        $formatted_inspections[] = [
            'insp_id' => (int)$inspection['insp_id'],
            'inspector_id' => (int)$inspection['inspector_id'],
            'jny_unit_id' => (int)$inspection['jny_unit_id'],
            'rt_id' => (int)$inspection['rt_id'],
            'driver_name' => $inspection['driver_name'],
            'inspection_datetime' => $inspection['inspection_datetime'],
            'odometer' => $inspection['odometer'] ? (float)$inspection['odometer'] : null,
            'location' => $inspection['location'],
            'overall_status' => $inspection['overall_status'],
            'remarks' => $inspection['remarks'],
            'submitted_at' => $inspection['submitted_at'],
            'reviewed_by' => $inspection['reviewed_by'] ? (int)$inspection['reviewed_by'] : null,
            'reviewed_at' => $inspection['reviewed_at'],
            'review_status' => $inspection['review_status'],
            'unit_name' => $inspection['unit_name'],
            'inspector_name' => $inspection['inspector_name'],
            'report_type' => $inspection['report_type'],
            'required_checked' => $required_checked,
            'required_total' => $required_total,
            'required_percentage' => $required_percentage
        ];
    }
    
    json_response([
        'ok' => true,
        'inspections' => $formatted_inspections,
        'count' => count($formatted_inspections)
    ]);
    
} catch (PDOException $e) {
    json_response(['ok' => false, 'error' => 'Database error: ' . $e->getMessage()], 500);
} catch (Exception $e) {
    json_response(['ok' => false, 'error' => 'Server error: ' . $e->getMessage()], 500);
}
?>
