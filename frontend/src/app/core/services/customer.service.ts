import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CustomerRequest, CustomerResponse } from '../models/customer.models';
import { ListQuery, PageResult } from '../models/page-result.models';
import { toHttpParams } from './query-params.service';

@Service()
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Customers`;

  getAll(page = 1, pageSize = 10): Observable<PageResult<CustomerResponse>> {
    return this.http.get<PageResult<CustomerResponse>>(this.apiUrl, {
      params: { page, pagesize: pageSize },
    });
  }

  getById(id: number): Observable<CustomerResponse> {
    return this.http.get<CustomerResponse>(`${this.apiUrl}/${id}`);
  }

  create(body: CustomerRequest): Observable<CustomerResponse> {
    return this.http.post<CustomerResponse>(this.apiUrl, body);
  }

  update(id: number, body: CustomerRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, body);
  }

  deactivate(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/deactivate`, null);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
  getPage(q: ListQuery): Observable<PageResult<CustomerResponse>> {  // غيّر النوع لكل service
  return this.http.get<PageResult<CustomerResponse>>(this.apiUrl, { params: toHttpParams(q) });
}
}