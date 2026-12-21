import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ListQuery, PageResult } from '../models/page-result.models';
import {
  TruckImageUploadResponse,
  TruckRequest,
  TruckResponse,
} from '../models/truck.models';
import { toHttpParams } from './query-params.service';

@Injectable({ providedIn: 'root' })
export class TruckService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Trucks`;

  getAll(page = 1, pageSize = 10): Observable<PageResult<TruckResponse>> {
    return this.http.get<PageResult<TruckResponse>>(this.apiUrl, {
      params: { page, pagesize: pageSize },
    });
  }

  create(body: TruckRequest): Observable<TruckResponse> {
    return this.http.post<TruckResponse>(this.apiUrl, body);
  }

  update(id: number, body: TruckRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  uploadImage(file: File): Observable<TruckImageUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<TruckImageUploadResponse>(`${this.apiUrl}/upload-image`, formData);
  }
  getPage(q: ListQuery): Observable<PageResult<TruckResponse>> {  
  return this.http.get<PageResult<TruckResponse>>(this.apiUrl, { params: toHttpParams(q) });
}
}
