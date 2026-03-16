<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once '../db.php';

try {
    // Log the request
    error_log("Upload attachment request received");
    error_log("Request method: " . $_SERVER['REQUEST_METHOD']);
    error_log("Files data: " . print_r($_FILES, true));
    error_log("POST data: " . print_r($_POST, true));

    // Check if this is a POST request
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Only POST requests are allowed');
    }

    // Check if image file was uploaded
    if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
        $errorCode = isset($_FILES['image']['error']) ? $_FILES['image']['error'] : 'no_file';
        $errorMessage = 'No image file uploaded or upload error occurred (code: ' . $errorCode . ')';
        error_log($errorMessage);
        throw new Exception($errorMessage);
    }

    // Get POST data
    $inspId = isset($_POST['insp_id']) ? (int)$_POST['insp_id'] : 0;
    $description = isset($_POST['description']) ? trim($_POST['description']) : '';

    error_log("Inspection ID: " . $inspId);
    error_log("Description: " . $description);

    if ($inspId <= 0) {
        throw new Exception('Invalid inspection ID');
    }

    // Get file info
    $file = $_FILES['image'];
    $fileName = $file['name'];
    $fileSize = $file['size'];
    $fileTmpPath = $file['tmp_name'];
    $fileType = $file['type'];

    error_log("File info - Name: $fileName, Size: $fileSize, Type: $fileType");

    // Validate file type
    $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!in_array($fileType, $allowedTypes)) {
        throw new Exception('Invalid file type. Only JPEG, PNG, and GIF images are allowed');
    }

    // Validate file size (max 10MB)
    $maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if ($fileSize > $maxSize) {
        throw new Exception('File too large. Maximum size is 10MB');
    }

    // Create upload directory if it doesn't exist
    $uploadDir = '../inspection_attachments/';
    if (!file_exists($uploadDir)) {
        if (!mkdir($uploadDir, 0777, true)) {
            throw new Exception('Failed to create upload directory');
        }
        error_log("Created upload directory: $uploadDir");
    }

    // Generate unique filename
    $fileExtension = pathinfo($fileName, PATHINFO_EXTENSION);
    $uniqueFileName = 'inspection_' . $inspId . '_' . time() . '_' . mt_rand(1000, 9999) . '.' . $fileExtension;
    $uploadPath = $uploadDir . $uniqueFileName;

    error_log("Upload path: $uploadPath");

    // Move the uploaded file
    if (!move_uploaded_file($fileTmpPath, $uploadPath)) {
        throw new Exception('Failed to move uploaded file');
    }

    error_log("File moved successfully to: $uploadPath");

    // Get uploaded_by from session or token (you may need to adjust this based on your auth system)
    $uploadedBy = 1; // Default to admin for now, you should get this from your authentication system

    // Insert into database
    $sql = "INSERT INTO ins_attachment (insp_id, image_path, file_name, file_size, mime_type, description, uploaded_by) 
            VALUES (?, ?, ?, ?, ?, ?, ?)";
    
    $stmt = $pdo->prepare($sql);
    $result = $stmt->execute([
        $inspId,
        $uniqueFileName, // Store only the filename, not the full path
        $fileName,
        $fileSize,
        $fileType,
        $description,
        $uploadedBy
    ]);

    if (!$result) {
        // If database insert fails, remove the uploaded file
        unlink($uploadPath);
        $errorInfo = $stmt->errorInfo();
        throw new Exception('Failed to save attachment information to database: ' . $errorInfo[2]);
    }

    $attachmentId = $pdo->lastInsertId();
    error_log("Database insert successful, attachment ID: $attachmentId");

    // Return success response
    echo json_encode([
        'ok' => true,
        'message' => 'Image uploaded successfully',
        'attachment_id' => $attachmentId,
        'path' => $uniqueFileName,
        'file_name' => $fileName,
        'file_size' => $fileSize,
        'mime_type' => $fileType
    ]);

} catch (Exception $e) {
    // Log error
    error_log("Upload attachment error: " . $e->getMessage());
    
    // Return error response
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => $e->getMessage()
    ]);
}
?>
