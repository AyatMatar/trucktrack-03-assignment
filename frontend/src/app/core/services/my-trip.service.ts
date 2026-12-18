import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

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
}