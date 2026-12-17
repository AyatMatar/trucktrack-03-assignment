import { UserRole } from './auth.models';

export interface CreateAccountRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  role: UserRole;
  temporaryPassword: string;
}

export interface CreateAccountResponse {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
