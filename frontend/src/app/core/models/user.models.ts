import { UserRole } from './auth.models';

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: UserRole;
  isActive: boolean;
}
export interface DriverResponse {
  id: number;
  fullName: string;
  isActive: boolean;
}
