<?php
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../db.php';

try {
    $insp_id = isset($_GET['insp_id']) ? (int)$_GET['insp_id'] : 0;
    
    if ($insp_id <= 0) {
        json_response(['ok' => false, 'error' => 'Invalid inspection ID'], 400);
    }
    
    // Fetch main inspection details
    $sql = "
        SELECT 
            ih.*,
            ii.full_name as inspector_name,
            ii.employee_no,
            ii.email as inspector_email,
            reviewer.full_name as reviewer_name,
            reviewer.employee_no as reviewer_employee_no,
            reviewer.email as reviewer_email,
            jte.plateModel as unit_name,
            jte.make,
            jte.color,
            jte.type,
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
        LEFT JOIN ins_inspector reviewer ON ih.reviewed_by = reviewer.inspector_id
        LEFT JOIN jny_truck_equipment jte ON ih.jny_unit_id = jte.id
        LEFT JOIN ins_report_type rt ON ih.rt_id = rt.rt_id
        WHERE ih.insp_id = :insp_id
    ";
    
    $stmt = $pdo->prepare($sql);
    $stmt->bindParam(':insp_id', $insp_id, PDO::PARAM_INT);
    $stmt->execute();
    $inspection = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$inspection) {
        echo json_encode([
            'ok' => false,
            'error' => 'Inspection not found'
        ]);
        exit;
    }
    
    // Fetch inspection items with details and their associated findings
    $items_sql = "
        SELECT 
            iid.*,
            iii.item_name,
            iii.item_code,
            ucl.is_required
        FROM ins_inspection_detail iid
        LEFT JOIN ins_inspection_item iii ON iid.item_id = iii.item_id
        LEFT JOIN ins_unit_checklist ucl ON iid.item_id = ucl.item_id 
            AND iid.insp_id IN (SELECT insp_id FROM ins_inspection_header WHERE jny_unit_id = ucl.jny_unit_id)
        WHERE iid.insp_id = :insp_id
        ORDER BY iii.item_name
    ";
    
    $stmt = $pdo->prepare($items_sql);
    $stmt->bindParam(':insp_id', $insp_id, PDO::PARAM_INT);
    $stmt->execute();
    $items = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Fetch findings
    $findings_sql = "
        SELECT *
        FROM ins_inspection_finding
        WHERE insp_id = :insp_id
        ORDER BY priority DESC, finding_id
    ";
    
    $stmt = $pdo->prepare($findings_sql);
    $stmt->bindParam(':insp_id', $insp_id, PDO::PARAM_INT);
    $stmt->execute();
    $findings = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Group findings by detail_id and separate general findings
    $findings_by_detail = [];
    $general_findings = [];
    foreach ($findings as $finding) {
        $detail_id = $finding['detail_id'];
        if ($detail_id) {
            if (!isset($findings_by_detail[$detail_id])) {
                $findings_by_detail[$detail_id] = [];
            }
            $findings_by_detail[$detail_id][] = $finding;
        } else {
            // General findings not linked to specific items
            $general_findings[] = $finding;
        }
    }
    
    // Attach findings to their corresponding items
    foreach ($items as &$item) {
        $item['findings'] = [];
        if (isset($findings_by_detail[$item['detail_id']])) {
            $item['findings'] = $findings_by_detail[$item['detail_id']];
        }
    }
    
    // Fetch attachments
    $attachments_sql = "
        SELECT 
            a.attachment_id,
            a.insp_id,
            a.image_path,
            a.file_name,
            a.file_size,
            a.mime_type,
            a.description,
            a.uploaded_at,
            a.uploaded_by
        FROM ins_attachment a
        WHERE a.insp_id = :insp_id
        ORDER BY a.uploaded_at DESC
    ";
    
    $stmt = $pdo->prepare($attachments_sql);
    $stmt->bindParam(':insp_id', $insp_id, PDO::PARAM_INT);
    $stmt->execute();
    $attachments = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Format the response
    $required_checked = (int)$inspection['required_checked'];
    $required_total = (int)$inspection['required_total'];
    $required_percentage = $required_total > 0 ? round(($required_checked / $required_total) * 100, 1) : 0;
    
    $formatted_inspection = [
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
        'required_percentage' => $required_percentage,
        'inspector_details' => [
            'full_name' => $inspection['inspector_name'],
            'employee_no' => $inspection['employee_no'],
            'email' => $inspection['inspector_email']
        ],
        'reviewer_details' => $inspection['reviewer_name'] ? [
            'full_name' => $inspection['reviewer_name'],
            'employee_no' => $inspection['reviewer_employee_no'],
            'email' => $inspection['reviewer_email']
        ] : null,
        'unit_details' => [
            'plateModel' => $inspection['unit_name'],
            'make' => $inspection['make'],
            'color' => $inspection['color'],
            'type' => $inspection['type']
        ],
        'inspection_items' => array_map(function($item) {
            return [
                'detail_id' => (int)$item['detail_id'],
                'item_id' => (int)$item['item_id'],
                'item_name' => $item['item_name'],
                'item_code' => $item['item_code'],
                'is_present' => (bool)$item['is_present'],
                'condition_status' => $item['condition_status'],
                'remarks' => $item['remarks'],
                'photo_path' => $item['photo_path'],
                'is_required' => (bool)($item['is_required'] ?? 0),
                'findings' => array_map(function($finding) {
                    return [
                        'finding_id' => (int)$finding['finding_id'],
                        'finding_type' => $finding['finding_type'],
                        'description' => $finding['description'],
                        'priority' => $finding['priority'],
                        'action_taken' => $finding['action_taken'],
                        'status' => $finding['status'],
                        'created_at' => $finding['created_at'],
                        'resolved_at' => $finding['resolved_at'],
                        'resolved_by' => $finding['resolved_by'] ? (int)$finding['resolved_by'] : null
                    ];
                }, $item['findings'] ?? [])
            ];
        }, $items),
        'findings' => array_map(function($finding) {
            return [
                'finding_id' => (int)$finding['finding_id'],
                'finding_type' => $finding['finding_type'],
                'description' => $finding['description'],
                'priority' => $finding['priority'],
                'action_taken' => $finding['action_taken'],
                'status' => $finding['status'],
                'created_at' => $finding['created_at'],
                'resolved_at' => $finding['resolved_at'],
                'resolved_by' => $finding['resolved_by'] ? (int)$finding['resolved_by'] : null
            ];
        }, $general_findings),
        'attachments' => array_map(function($attachment) {
            return [
                'attachment_id' => (int)$attachment['attachment_id'],
                'insp_id' => (int)$attachment['insp_id'],
                'image_path' => $attachment['image_path'],
                'file_name' => $attachment['file_name'],
                'file_size' => (float)$attachment['file_size'],
                'mime_type' => $attachment['mime_type'],
                'description' => $attachment['description'],
                'uploaded_at' => $attachment['uploaded_at'],
                'uploaded_by' => (int)$attachment['uploaded_by']
            ];
        }, $attachments)
    ];
    
    json_response([
        'ok' => true,
        'inspection' => $formatted_inspection
    ]);
    
} catch (PDOException $e) {
    json_response(['ok' => false, 'error' => 'Database error: ' . $e->getMessage()], 500);
} catch (Exception $e) {
    json_response(['ok' => false, 'error' => 'Server error: ' . $e->getMessage()], 500);
}
?>
