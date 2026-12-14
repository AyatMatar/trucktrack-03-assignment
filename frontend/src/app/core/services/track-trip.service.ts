import { Service } from '@angular/core';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicTripTracking } from '../../Pages/track-trip/track-trip';

@Service()
export class TrackTrip {}
@Injectable({ providedIn: 'root' })
export class TrackTripService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tracking`;

  getTrackingByToken(token: string): Observable<PublicTripTracking> {
    return this.http.get<PublicTripTracking>(
      `${this.baseUrl}/${encodeURIComponent(token)}`
    );
  }
}