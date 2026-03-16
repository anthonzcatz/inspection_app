// API Configuration - Centralized Domain Settings
// ===========================================
// CHANGE ONLY THIS SECTION TO UPDATE DOMAIN
// ===========================================
const DOMAIN_SETTINGS = {
  // Set your domain here (e.g., 'https://your-domain.com')
  PRODUCTION_DOMAIN: 'https://inspection.jdco.online',
  // DEVELOPMENT_DOMAIN: 'https://jdco.online', // Change to localhost if needed
  
  // Local development (uncomment and modify if using localhost)
  // DEVELOPMENT_DOMAIN: 'http://192.168.1.58/inspection_app',
  DEVELOPMENT_DOMAIN: 'https://inspection.jdco.online',
  
  // API path (usually '/api')
  API_PATH: '/api',
  
  // User images path (usually '/api/user_img')
  USER_IMAGES_PATH: '/api/user_img',
};
// ===========================================
// END OF SETTINGS - DO NOT MODIFY BELOW
// ===========================================

// Auto-detects base URL
const getApiBaseUrl = (): string => {
  // For development
  if (__DEV__) {
    return `${DOMAIN_SETTINGS.DEVELOPMENT_DOMAIN}${DOMAIN_SETTINGS.API_PATH}`;
  }
  
  // For production
  return `${DOMAIN_SETTINGS.PRODUCTION_DOMAIN}${DOMAIN_SETTINGS.API_PATH}`;
};

// Get base URL for images (without /api)
const getBaseUrl = (): string => {
  if (__DEV__) {
    return DOMAIN_SETTINGS.DEVELOPMENT_DOMAIN;
  }
  return DOMAIN_SETTINGS.PRODUCTION_DOMAIN;
};

export const API_BASE_URL: string = getApiBaseUrl();
export const BASE_URL: string = getBaseUrl();

// API Endpoints
export const API_ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/login.php`,
  PROFILE: `${API_BASE_URL}/employee/profile.php`,
  INSPECTOR_PROFILE: `${API_BASE_URL}/inspector/profile.php`,
  UPLOAD_IMAGE: `${API_BASE_URL}/upload_image.php`,
  UPDATE_PROFILE: `${API_BASE_URL}/update_profile.php`,
  INSPECTIONS: `${API_BASE_URL}/inspection/get_inspections.php`,
  INSPECTION_DETAIL: `${API_BASE_URL}/inspection/get_inspection_detail.php`,
  INSPECTION_SETUP: `${API_BASE_URL}/inspection/setup.php`,
  INSPECTION_SUBMIT: `${API_BASE_URL}/inspection/submit.php`,
  UPLOAD_ATTACHMENT: `${API_BASE_URL}/inspection/upload_attachment.php`,
  ASSIGNED_UNITS: `${API_BASE_URL}/inspection/assigned_units.php`,
  ASSIGNED_INSPECTIONS: `${API_BASE_URL}/inspection/assigned_inspections.php`,
  CHECK_DAILY_SUBMISSION: `${API_BASE_URL}/inspection/check_daily_submission.php`,
  CHECK_WEEKLY_SUBMISSION: `${API_BASE_URL}/inspection/check_weekly_submission.php`,
  CHECK_MONTHLY_SUBMISSION: `${API_BASE_URL}/inspection/check_monthly_submission.php`,
  CHECK_QUARTERLY_SUBMISSION: `${API_BASE_URL}/inspection/check_quarterly_submission.php`,
  DASHBOARD: `${API_BASE_URL}/inspection/dashboard.php`,
  REPORTS: `${API_BASE_URL}/reports.php`,
};

// Image URLs
export const IMAGE_URLS = {
  USER_IMAGES: `${BASE_URL}${DOMAIN_SETTINGS.USER_IMAGES_PATH}`,
  INSPECTION_ATTACHMENTS: `${BASE_URL}/api/inspection_attachments`,
};

export default {
  API_BASE_URL,
  BASE_URL,
  API_ENDPOINTS,
  IMAGE_URLS,
};
