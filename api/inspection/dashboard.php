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

  // Get current date for calculations
  $current_date = date('Y-m-d');
  $current_week_start = date('Y-m-d', strtotime('monday this week'));
  $current_month_start = date('Y-m-01');
  $current_quarter_start = date('Y-m-d', strtotime('first day of january this year +'.(floor((date('n')-1)/3)*3).' months'));

  // Initialize statistics array
  $stats = [
    'inspections_today' => 0,
    'inspections_weekly' => 0,
    'inspections_monthly' => 0,
    'inspections_quarterly' => 0,
    'pending_review' => 0,
    'completed_inspections' => 0,
    'issues_found' => 0,
    'assigned_units' => 0,
    'units_to_inspect_today' => 0,
    'units_to_inspect_weekly' => 0,
    'units_to_inspect_monthly' => 0,
    'units_to_inspect_quarterly' => 0
  ];

  // Get inspection statistics
  $stats_sql = "SELECT 
                  COUNT(CASE WHEN DATE(inspection_datetime) = :current_date THEN 1 END) as inspections_today,
                  COUNT(CASE WHEN inspection_datetime >= :current_week_start AND rt_id = 2 THEN 1 END) as inspections_weekly,
                  COUNT(CASE WHEN inspection_datetime >= :current_month_start AND rt_id = 3 THEN 1 END) as inspections_monthly,
                  COUNT(CASE WHEN inspection_datetime >= :current_quarter_start AND rt_id = 4 THEN 1 END) as inspections_quarterly,
                  COUNT(CASE WHEN review_status = 'pending' THEN 1 END) as pending_review,
                  COUNT(CASE WHEN review_status = 'approved' THEN 1 END) as completed_inspections,
                  COUNT(*) as total_inspections
                FROM ins_inspection_header 
                WHERE inspector_id = :inspector_id";
  
  $stmt = $pdo->prepare($stats_sql);
  $stmt->execute([
    ':current_date' => $current_date,
    ':current_week_start' => $current_week_start,
    ':current_month_start' => $current_month_start,
    ':current_quarter_start' => $current_quarter_start,
    ':inspector_id' => $inspector_id
  ]);
  
  $inspection_stats = $stmt->fetch(PDO::FETCH_ASSOC);
  
  if ($inspection_stats) {
    $stats['inspections_today'] = (int)$inspection_stats['inspections_today'];
    $stats['inspections_weekly'] = (int)$inspection_stats['inspections_weekly'];
    $stats['inspections_monthly'] = (int)$inspection_stats['inspections_monthly'];
    $stats['inspections_quarterly'] = (int)$inspection_stats['inspections_quarterly'];
    $stats['pending_review'] = (int)$inspection_stats['pending_review'];
    $stats['completed_inspections'] = (int)$inspection_stats['completed_inspections'];
  }

  // Get issues found (open findings from inspections)
  $issues_sql = "SELECT COUNT(DISTINCT ih.insp_id) as issues_found
                 FROM ins_inspection_header ih
                 INNER JOIN ins_inspection_finding f ON ih.insp_id = f.insp_id
                 WHERE ih.inspector_id = :inspector_id AND f.status = 'open'";
  
  $stmt = $pdo->prepare($issues_sql);
  $stmt->execute([':inspector_id' => $inspector_id]);
  $issues_result = $stmt->fetch(PDO::FETCH_ASSOC);
  
  if ($issues_result) {
    $stats['issues_found'] = (int)$issues_result['issues_found'];
  }

  // Get assigned units count
  $units_sql = "SELECT COUNT(*) as assigned_units
                FROM ins_inspector_unit 
                WHERE inspector_id = :inspector_id AND status = 1 AND (date_end IS NULL OR date_end > NOW())";
  
  $stmt = $pdo->prepare($units_sql);
  $stmt->execute([':inspector_id' => $inspector_id]);
  $units_result = $stmt->fetch(PDO::FETCH_ASSOC);
  
  if ($units_result) {
    $stats['assigned_units'] = (int)$units_result['assigned_units'];
  }

  // Get units to inspect statistics (excluding already inspected/submitted units by report type)
  $units_to_inspect_sql = "SELECT 
                            (SELECT COUNT(DISTINCT iu.jny_unit_id) 
                             FROM ins_inspector_unit iu 
                             WHERE iu.inspector_id = :inspector_id_today 
                             AND iu.status = 1 
                             AND (iu.date_end IS NULL OR iu.date_end > NOW())
                             AND NOT EXISTS (
                               SELECT 1 FROM ins_inspection_header ih 
                               WHERE ih.inspector_id = iu.inspector_id 
                               AND ih.jny_unit_id = iu.jny_unit_id 
                               AND DATE(ih.inspection_datetime) = :current_date_today
                               AND ih.submitted_at IS NOT NULL
                               AND ih.rt_id = 1
                             )
                            ) as units_to_inspect_today,
                            (SELECT COUNT(DISTINCT iu.jny_unit_id) 
                             FROM ins_inspector_unit iu 
                             WHERE iu.inspector_id = :inspector_id_weekly 
                             AND iu.status = 1 
                             AND (iu.date_end IS NULL OR iu.date_end > NOW())
                             AND NOT EXISTS (
                               SELECT 1 FROM ins_inspection_header ih 
                               WHERE ih.inspector_id = iu.inspector_id 
                               AND ih.jny_unit_id = iu.jny_unit_id 
                               AND DATE(ih.inspection_datetime) >= :current_week_start_weekly
                               AND ih.submitted_at IS NOT NULL
                               AND ih.rt_id = 2
                             )
                            ) as units_to_inspect_weekly,
                            (SELECT COUNT(DISTINCT iu.jny_unit_id) 
                             FROM ins_inspector_unit iu 
                             WHERE iu.inspector_id = :inspector_id_monthly 
                             AND iu.status = 1 
                             AND (iu.date_end IS NULL OR iu.date_end > NOW())
                             AND NOT EXISTS (
                               SELECT 1 FROM ins_inspection_header ih 
                               WHERE ih.inspector_id = iu.inspector_id 
                               AND ih.jny_unit_id = iu.jny_unit_id 
                               AND DATE(ih.inspection_datetime) >= :current_month_start_monthly
                               AND ih.submitted_at IS NOT NULL
                               AND ih.rt_id = 3
                             )
                            ) as units_to_inspect_monthly,
                            (SELECT COUNT(DISTINCT iu.jny_unit_id) 
                             FROM ins_inspector_unit iu 
                             WHERE iu.inspector_id = :inspector_id_quarterly 
                             AND iu.status = 1 
                             AND (iu.date_end IS NULL OR iu.date_end > NOW())
                             AND NOT EXISTS (
                               SELECT 1 FROM ins_inspection_header ih 
                               WHERE ih.inspector_id = iu.inspector_id 
                               AND ih.jny_unit_id = iu.jny_unit_id 
                               AND DATE(ih.inspection_datetime) >= :current_quarter_start_quarterly
                               AND ih.submitted_at IS NOT NULL
                               AND ih.rt_id = 4
                             )
                            ) as units_to_inspect_quarterly";
  
  $stmt = $pdo->prepare($units_to_inspect_sql);
  $stmt->execute([
    ':current_date_today' => $current_date,
    ':current_week_start_weekly' => $current_week_start,
    ':current_month_start_monthly' => $current_month_start,
    ':current_quarter_start_quarterly' => $current_quarter_start,
    ':inspector_id_today' => $inspector_id,
    ':inspector_id_weekly' => $inspector_id,
    ':inspector_id_monthly' => $inspector_id,
    ':inspector_id_quarterly' => $inspector_id
  ]);
  $units_to_inspect_result = $stmt->fetch(PDO::FETCH_ASSOC);
  
  if ($units_to_inspect_result) {
    $stats['units_to_inspect_today'] = (int)$units_to_inspect_result['units_to_inspect_today'];
    $stats['units_to_inspect_weekly'] = (int)$units_to_inspect_result['units_to_inspect_weekly'];
    $stats['units_to_inspect_monthly'] = (int)$units_to_inspect_result['units_to_inspect_monthly'];
    $stats['units_to_inspect_quarterly'] = (int)$units_to_inspect_result['units_to_inspect_quarterly'];
  }

  // Get recent activities
  $activities_sql = "SELECT 
                       ih.insp_id,
                       ih.inspection_datetime,
                       ih.overall_status,
                       ih.review_status,
                       ih.submitted_at,
                       jte.plateModel as unit_code,
                       rt.name as report_type,
                       CASE 
                         WHEN ih.review_status = 'pending' THEN 'Inspection Submitted'
                         WHEN ih.review_status = 'approved' THEN 'Inspection Approved'
                         WHEN ih.review_status = 'rejected' THEN 'Inspection Rejected'
                         ELSE 'Inspection Completed'
                       END as activity_title,
                       CONCAT(rt.name, ' inspection - ', jte.plateModel) as description,
                       CASE 
                         WHEN ih.review_status = 'pending' THEN 'pending'
                         WHEN ih.overall_status = 'for_repair' OR ih.overall_status = 'not_roadworthy' THEN 'warning'
                         ELSE 'completed'
                       END as activity_status
                     FROM ins_inspection_header ih
                     LEFT JOIN jny_truck_equipment jte ON ih.jny_unit_id = jte.id
                     LEFT JOIN ins_report_type rt ON ih.rt_id = rt.rt_id
                     WHERE ih.inspector_id = :inspector_id
                     ORDER BY ih.submitted_at DESC
                     LIMIT 10";
  
  $stmt = $pdo->prepare($activities_sql);
  $stmt->execute([':inspector_id' => $inspector_id]);
  $activities = $stmt->fetchAll(PDO::FETCH_ASSOC);

  // Format activities for frontend
  $formatted_activities = array_map(function($activity) {
    $submitted_time = strtotime($activity['submitted_at']);
    $current_time = time();
    $time_diff = $current_time - $submitted_time;
    
    // Format relative time with proper grammar
    if ($time_diff < 60) {
      $time_ago = 'Just now';
    } elseif ($time_diff < 3600) {
      $minutes = floor($time_diff / 60);
      $time_ago = $minutes == 1 ? '1 minute ago' : $minutes . ' minutes ago';
    } elseif ($time_diff < 86400) {
      $hours = floor($time_diff / 3600);
      $time_ago = $hours == 1 ? '1 hour ago' : $hours . ' hours ago';
    } elseif ($time_diff < 604800) {
      $days = floor($time_diff / 86400);
      $time_ago = $days == 1 ? '1 day ago' : $days . ' days ago';
    } else {
      $time_ago = date('M d, Y', $submitted_time);
    }
    
    return [
      'id' => (int)$activity['insp_id'],
      'title' => $activity['activity_title'],
      'description' => $activity['description'],
      'date' => $time_ago,
      'status' => $activity['activity_status'],
      'inspection_datetime' => $activity['inspection_datetime'],
      'overall_status' => $activity['overall_status'],
      'review_status' => $activity['review_status']
    ];
  }, $activities);

  // Get pending notifications
  $notifications_sql = "SELECT 
                          ih.insp_id,
                          ih.inspection_datetime,
                          jte.plateModel as unit_code,
                          rt.name as report_type,
                          CASE 
                            WHEN ih.review_status = 'pending' THEN 'Inspection Pending Review'
                            WHEN ih.overall_status = 'for_repair' THEN 'Unit Requires Repair'
                            WHEN ih.overall_status = 'not_roadworthy' THEN 'Unit Not Roadworthy'
                            ELSE 'Inspection Completed'
                          END as notification_title,
                          CONCAT(rt.name, ' inspection for ', jte.plateModel, ' requires attention') as message,
                          ih.submitted_at,
                          CASE 
                            WHEN ih.overall_status = 'not_roadworthy' THEN 'critical'
                            WHEN ih.overall_status = 'for_repair' THEN 'warning'
                            WHEN ih.review_status = 'pending' THEN 'info'
                            ELSE 'success'
                          END as notification_type
                        FROM ins_inspection_header ih
                        LEFT JOIN jny_truck_equipment jte ON ih.jny_unit_id = jte.id
                        LEFT JOIN ins_report_type rt ON ih.rt_id = rt.rt_id
                        WHERE ih.inspector_id = :inspector_id 
                        AND (ih.review_status = 'pending' OR ih.overall_status IN ('for_repair', 'not_roadworthy'))
                        ORDER BY ih.submitted_at DESC
                        LIMIT 5";
  
  $stmt = $pdo->prepare($notifications_sql);
  $stmt->execute([':inspector_id' => $inspector_id]);
  $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);

  // Format notifications for frontend
  $formatted_notifications = array_map(function($notification) {
    $submitted_time = strtotime($notification['submitted_at']);
    $current_time = time();
    $time_diff = $current_time - $submitted_time;
    
    // Format relative time with proper grammar
    if ($time_diff < 60) {
      $time_ago = 'Just now';
    } elseif ($time_diff < 3600) {
      $minutes = floor($time_diff / 60);
      $time_ago = $minutes == 1 ? '1 minute ago' : $minutes . ' minutes ago';
    } elseif ($time_diff < 86400) {
      $hours = floor($time_diff / 3600);
      $time_ago = $hours == 1 ? '1 hour ago' : $hours . ' hours ago';
    } else {
      $time_ago = floor($time_diff / 86400) . ' days ago';
    }
    
    return [
      'id' => (int)$notification['insp_id'],
      'title' => $notification['notification_title'],
      'message' => $notification['message'],
      'time' => $time_ago,
      'type' => $notification['notification_type']
    ];
  }, $notifications);

  // Format response
  json_response([
    'ok' => true,
    'stats' => $stats,
    'recent_activities' => $formatted_activities,
    'notifications' => $formatted_notifications,
    'last_updated' => date('Y-m-d H:i:s')
  ]);

} catch (Throwable $e) {
  error_log('Dashboard data fetch error: ' . $e->getMessage());
  error_log('Dashboard data fetch error trace: ' . $e->getTraceAsString());
  json_response(['ok' => false, 'error' => 'SERVER_ERROR', 'details' => $e->getMessage()], 500);
}
