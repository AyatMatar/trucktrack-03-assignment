import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AssignTripRequest,
  CancelTripRequest,
  CreateTripRequest,
  TripResponse,
  TripListResponse,
  TripListQuery,
  TripDetailsResponse,
  RoutePoint,
} from '../models/trip.models';
import { PageResult } from '../models/page-result.models';

@Service()
export class TripService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Trips`;

  getAll(query: TripListQuery): Observable<PageResult<TripListResponse>> {
    let params = new HttpParams().set('page', query.page).set('pagesize', query.pageSize);

    if (query.searchTerm?.trim()) {
      params = params.set('searchTerm', query.searchTerm.trim());
    }

    if (query.status) {
      params = params.set('status', query.status);
    }

    if (query.customerId != null) {
      params = params.set('customerId', query.customerId);
    }

    if (query.driverId != null) {
      params = params.set('driverId', query.driverId);
    }

    if (query.truckId != null) {
      params = params.set('truckId', query.truckId);
    }

    if (query.fromDate) {
      params = params.set('fromDate', query.fromDate);
    }

    if (query.toDate) {
      params = params.set('toDate', query.toDate);
    }

    if (query.sortBy) {
      params = params.set('sortBy', query.sortBy);
    }

    if (query.sortDescending !== undefined) {
      params = params.set('sortDescending', query.sortDescending);
    }

    return this.http.get<PageResult<TripListResponse>>(this.apiUrl, {
      params,
    });
  }

  getDetails(id: number): Observable<TripDetailsResponse> {
    return this.http.get<TripDetailsResponse>(`${this.apiUrl}/${id}/details`);
  }

  getReplay(id: number): Observable<RoutePoint[]> {
  return this.http.get<RoutePoint[]>(`${this.apiUrl}/${id}/replay`);
}

  getById(id: number): Observable<TripResponse> {
    return this.http.get<TripResponse>(`${this.apiUrl}/${id}`);
  }

  create(body: CreateTripRequest): Observable<TripResponse> {
    return this.http.post<TripResponse>(this.apiUrl, body);
  }

  update(id: number, body: CreateTripRequest): Observable<TripResponse> {
    return this.http.put<TripResponse>(`${this.apiUrl}/${id}`, body);
  }

  assign(id: number, body: AssignTripRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/assign`, body);
  }

  dispatch(id: number): Observable<TripResponse> {
    return this.http.post<TripResponse>(`${this.apiUrl}/${id}/dispatch`, {});
  }

  cancel(id: number, body: CancelTripRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/cancel`, body);
  }

  close(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/close`, {});
  }
}
