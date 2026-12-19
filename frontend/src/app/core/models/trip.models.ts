import { ZoneType } from './zone.models';

export type TripStatus =
  | 'Planned'
  | 'Dispatched'
  | 'InTransit'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export interface CreateTripRequest {
  reference: string;
  customerId: number;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  plannedStart: string;
  expectedArrival: string;
  zoneIds: number[];
}

export interface AssignTripRequest {
  truckId: number;
  driverId: number;
}

export interface TripStopResponse {
  zoneId: number;
  zoneName: string;
  zoneType: ZoneType;
  sequence: number;
}

export interface TripResponse {
  id: number;
  reference: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  plannedStart: string;
  expectedArrival: string;
  status: TripStatus;
  stops: TripStopResponse[];
}