/**
 * Authentication API endpoints used throughout the application
 * 
 * @property {string} LOGIN - Endpoint for user login (POST)
 * @property {string} LOGOUT - Endpoint for user logout (POST)
 */
export const AUTH_ENDPOINTS = {
  LOGIN: '/api/v1/login', // POST
  LOGOUT: '/api/v1/logout', // POST
  REFRESH: '/api/v1/refresh', // POST
  USER: '/api/v1/user', // GET
  UPDATE_PASSWORD: '/api/v1/update-password', // PUT
  RESEND_EMAIL: '/api/v1/email/resend', // POST
  FORGOT_PASSWORD: '/api/v1/forgot-password', // POST
  RESET_PASSWORD: '/api/v1/reset-password', // POST
};

