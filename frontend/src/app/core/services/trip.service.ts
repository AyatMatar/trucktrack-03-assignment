import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AssignTripRequest,
  CreateTripRequest,
  TripResponse,
} from '../models/trip.models';

@Service()
export class TripService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Trips`;

  create(body: CreateTripRequest): Observable<TripResponse> {
    return this.http.post<TripResponse>(this.apiUrl, body);
  }

  assign(id: number, body: AssignTripRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/assign`, body);
  }
}