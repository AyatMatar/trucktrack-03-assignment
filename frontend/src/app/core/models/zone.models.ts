export type ZoneType = 'Delivery' | 'Warehouse' | 'Restricted';

export interface ZoneResponse {
  id: number;
  name: string;
  type: ZoneType;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  customerId: number | null;
}

export interface ZoneRequest {
  name: string;
  type: ZoneType;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  customerId: number | null;
}