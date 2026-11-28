/**
 * API base URL
 * @constant
 */
export const BACKEND_API_URL = 'https://api.e-scooly.com/';

/**
 * Environment mode
 * @constant
 */
export const MODE_ENV = "development";

/**
 * App name
 * @constant
 */
export const APP_NAME = "e-Scooly";

/**
 * Local storage keys
 * @constant
 */
export const AUTH_TOKEN = "auth_token";
export const REFRESH_TOKEN = "refresh_token";
export const TOKEN_TYPE = "token_type";
export const USER_DATA = "user_data";

/**
 * Reverb (WebSocket) settings — must match backend-scooly/.env.
 * The key is the PUBLIC app key only (never the secret); it ships in the
 * web frontend too, so embedding it here is safe.
 *
 * Local dev:  REVERB_HOST = null (derives from BACKEND_API_URL), PORT 8080, SCHEME 'http'
 * Production: host api.e-scooly.com, PORT 443, SCHEME 'https' (wss)
 */
export const REVERB_APP_KEY = "f270f7e6c714ae83f5d0cbaedce7b92d";
/** null → derived from BACKEND_API_URL (same machine as the API). */
export const REVERB_HOST: string | null = "api.e-scooly.com";
export const REVERB_PORT = 443;
export const REVERB_SCHEME = "https";
