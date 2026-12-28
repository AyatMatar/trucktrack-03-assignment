import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResult } from '../models/page-result.models';
import { AuditLogItem, AuditLogQuery } from '../models/audit-log.models';

@Service()
export class AuditLogService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/AuditLogs`;

  getAll(query: AuditLogQuery): Observable<PageResult<AuditLogItem>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.userId != null) {
      params = params.set('userId', query.userId);
    }

    if (query.action?.trim()) {
      params = params.set('action', query.action.trim());
    }

    if (query.from) {
      params = params.set('from', query.from);
    }

    if (query.to) {
      params = params.set('to', query.to);
    }

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }

    return this.http.get<PageResult<AuditLogItem>>(this.apiUrl, { params });
  }
}
