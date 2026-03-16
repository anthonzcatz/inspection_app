<?php
require_once '_bootstrap.php';
require_once __DIR__ . '/db.php';

$data = read_json_body();
$inspector_id = $data['inspector_id'] ?? '';
$image_path = $data['image_path'] ?? '';

// Log for debugging
error_log("Profile update request - inspector_id: $inspector_id, image_path: $image_path");

if (empty($inspector_id)) {
    json_response(['ok' => false, 'error' => 'Missing inspector_id']);
}

try {
    // Build update query dynamically based on provided fields
    $updateFields = [];
    $params = [];
    
    if (!empty($image_path)) {
        $updateFields[] = "image_path = ?";
        $params[] = $image_path;
    }
    
    // Add other profile fields if they exist
    $profileFields = ['email', 'full_name', 'phone', 'address'];
    foreach ($profileFields as $field) {
        if (isset($data[$field])) {
            $updateFields[] = "$field = ?";
            $params[] = $data[$field];
        }
    }
    
    if (empty($updateFields)) {
        json_response(['ok' => false, 'error' => 'No fields to update']);
    }
    
    // Add inspector_id to params
    $params[] = $inspector_id;
    
    // Update ins_inspector table
    $sql = "UPDATE ins_inspector SET " . implode(', ', $updateFields) . " WHERE inspector_id = ?";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    
    if ($stmt->rowCount() > 0) {
        error_log("Profile updated successfully for inspector_id: $inspector_id");
        json_response(['ok' => true, 'message' => 'Profile updated successfully']);
    } else {
        error_log("No inspector found with inspector_id: $inspector_id or no changes made");
        json_response(['ok' => false, 'error' => 'Inspector not found or no changes made']);
    }
} catch (PDOException $e) {
    error_log("Database error: " . $e->getMessage());
    json_response(['ok' => false, 'error' => 'Database error: ' . $e->getMessage()]);
}
?>
