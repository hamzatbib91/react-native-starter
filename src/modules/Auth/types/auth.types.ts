export interface LoginProps {
  email: string;
  password: string;
  role?: string;
}

export interface Role {
  id: number;
  name: string;
}

export interface Auth {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  role: Role;
  role_id: number;
  guardian_id?: number | null;
  student_id?: number | null;
  staff_id?: number | null;
  guardian?: unknown | null;
  student?: unknown | null;
  staff?: unknown | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  [key: string]: unknown;
}

export interface AuthResponse {
  token_type: string;
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  user: Auth;
  is_impersonating: boolean;
}

export interface AuthMessage {
  message: string;
}

export interface ResetPasswordProps {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface UpdatePasswordProps {
  old_password: string;
  password: string;
  password_confirmation: string;
}
