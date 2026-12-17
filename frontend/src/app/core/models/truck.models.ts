export type TruckStatus = 'Available' | 'OnTrip' | 'Maintenance';

export interface TruckResponse {
  id: number;
  plateNumber: string;
  model: string;
  capacityTons: number;
  status: TruckStatus;
  photoUrl: string;
}

export interface TruckRequest {
  plateNumber: string;
  model: string;
  capacityTons: number;
  status: TruckStatus;
  photoUrl: string | null;
}

export interface TruckImageUploadResponse {
  imageUrl: string;
}
