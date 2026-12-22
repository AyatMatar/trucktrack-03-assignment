import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardKpis, DriverDashboard } from '../models/dashboard.models';

@Service()
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Dashboard`;

  getKpis(): Observable<DashboardKpis> {
    return this.http.get<DashboardKpis>(`${this.apiUrl}/kpis`);
  }

  getMyDashboard(): Observable<DriverDashboard> {
    return this.http.get<DriverDashboard>(`${environment.apiUrl}/my/dashboard`);
  }
}
