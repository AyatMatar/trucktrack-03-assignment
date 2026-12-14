export type UserRole = 'Admin' | 'Dispatcher' | 'Driver';

// what we send to POST /api/auth/login
export interface LoginRequest {
  email: string;
  password: string;
}

// what the API returns on a successful login
export interface LoginResponse {
  token: string;
  expiresAt: string;
  role: UserRole;
  mustChangePassword: boolean;
}
