<?php
require_once __DIR__ . '/db.php';

$stmt = $pdo->prepare('SELECT inspector_id, mpin FROM ins_inspector');
$stmt->execute();
$inspectors = $stmt->fetchAll();

foreach ($inspectors as $ins) {
    $hashed = password_hash($ins['mpin'], PASSWORD_DEFAULT);
    $update = $pdo->prepare('UPDATE ins_inspector SET mpin = :hashed WHERE inspector_id = :id');
    $update->execute([':hashed' => $hashed, ':id' => $ins['inspector_id']]);
    echo "Hashed MPIN for inspector " . $ins['inspector_id'] . "\n";
}

echo "All MPINs hashed successfully.\n";
?>
