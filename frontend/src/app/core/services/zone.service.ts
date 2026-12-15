import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ZoneRequest, ZoneResponse } from '../models/zone.models';
import { PageResult } from '../models/page-result.models';

@Service()
export class ZoneService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Zones`;

  getAll(page = 1, pageSize = 10): Observable<PageResult<ZoneResponse>> {
    return this.http.get<PageResult<ZoneResponse>>(this.apiUrl, {
      params: { page, pagesize: pageSize },
    });
  }

  getById(id: number): Observable<ZoneResponse> {
    return this.http.get<ZoneResponse>(`${this.apiUrl}/${id}`);
  }

  getByCustomer(
    customerId: number,
    page = 1,
    pageSize = 10
  ): Observable<PageResult<ZoneResponse>> {
    return this.http.get<PageResult<ZoneResponse>>(
      `${this.apiUrl}/customer/${customerId}`,
      {
        params: { page, pagesize: pageSize },
      }
    );
  }

  create(body: ZoneRequest): Observable<ZoneResponse> {
    return this.http.post<ZoneResponse>(this.apiUrl, body);
  }

  update(id: number, body: ZoneRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}