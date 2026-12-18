import { UserRole } from './auth.models';

export interface ProfileResponse {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  photoUrl: string | null;
  role: UserRole;
  licenceNumber: string | null;
  licenceExpiry: string | null;
}

export interface UpdateProfileRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  licenceNumber: string | null;
  licenceExpiry: string | null;
}
