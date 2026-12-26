import { ZoneType } from './zone.models';
import type { AlertType, AlertStatus } from '../services/alerts.service';

export type TripStatus =
  'Planned' | 'Dispatched' | 'InTransit' | 'Delivered' | 'Completed' | 'Cancelled';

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

export interface CancelTripRequest {
  reason: string;
}

export interface TripStopResponse {
  zoneId: number;
  zoneName: string;
  zoneType: ZoneType;
  sequence: number;
  arrivedAt: string | null;
  receiverName: string | null;
  podPhotoUrl: string | null;
}

export interface RecordProofOfDeliveryRequest {
  receiverName: string;
  podPhotoUrl: string;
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

export interface TripListResponse {
  id: number;
  reference: string;
  customerId: number;
  customerName: string;
  driverId: number | null;
  driverName: string | null;
  truckId: number | null;
  truckPlateNumber: string | null;
  plannedStart: string;
  expectedArrival: string;
  status: TripStatus;
}

export type TripSortBy =
  | 'reference'
  | 'customerName'
  | 'driverName'
  | 'truckPlateNumber'
  | 'plannedStart'
  | 'expectedArrival'
  | 'status';

export interface TripListQuery {
  page: number;
  pageSize: number;
  searchTerm?: string;
  status?: TripStatus;
  customerId?: number;
  driverId?: number;
  truckId?: number;
  fromDate?: string;
  toDate?: string;
  sortBy?: TripSortBy;
  sortDescending?: boolean;
}

export interface TripAlert {
  id: number;
  type: AlertType;
  message: string;
  latitude: number;
  longitude: number;
  status: AlertStatus;
  createdAt: string;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
  speedKmh: number;
  recordedAt: string;
}

// a stop on the trip page also carries its zone's position [added lat and lang] for the map markers section 6.2
export interface TripStopDetail extends TripStopResponse {
  latitude: number;
  longitude: number;
}

export interface TripDetailsResponse extends TripResponse {
  startedAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  trackingToken: string;
  cancelReason: string | null;
  truckId: number | null;
  driverId: number | null;
  alerts: TripAlert[];
  routeTravelled: RoutePoint[];
  stops: TripStopDetail[];
}
