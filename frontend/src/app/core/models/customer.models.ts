export interface CustomerResponse {
  id: number;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
}

export interface CustomerRequest {
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
}