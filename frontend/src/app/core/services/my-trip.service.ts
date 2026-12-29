import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { RecordProofOfDeliveryRequest, TripResponse } from '../models/trip.models';

export type MyTripStatus =
  'Planned' | 'Dispatched' | 'InTransit' | 'Delivered' | 'Completed' | 'Cancelled';

export interface MyTrip {
  id: number;
  reference: string;
  customerName: string;
  truckPlateNumber: string | null;
  plannedStart: string;
  expectedArrival: string;
  status: MyTripStatus;
}

export interface MyTripsPage {
  items: MyTrip[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

// the body the GPS simulator sends
export interface LocationPingRequest {
  latitude: number;
  longitude: number;
  speedKmh: number;
}

@Service()
export class MyTripsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/my-trips`;

  getMyTrips(page = 1, pageSize = 20) {
    return this.http.get<MyTripsPage>(this.baseUrl, { params: { page, pageSize } });
  }

  start(tripId: number) {
    return this.http.post(`${this.baseUrl}/${tripId}/start`, {});
  }

  getTrip(tripId: number) {
    return this.http.get<TripResponse>(`${this.baseUrl}/${tripId}`);
  }

  uploadPodPhoto(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ podPhotoUrl: string }>(`${this.baseUrl}/pod-photo`, formData);
  }

  recordPod(tripId: number, zoneId: number, dto: RecordProofOfDeliveryRequest) {
    return this.http.post<TripResponse>(`${this.baseUrl}/${tripId}/stops/${zoneId}/pod`, dto);
  }

  // live location from the phone extra feature ==> same endpoint the simulator uses
  sendPing(tripId: number, body: LocationPingRequest) {
    return this.http.post(`${environment.apiUrl}/trips/${tripId}/pings`, body);
  }
}
