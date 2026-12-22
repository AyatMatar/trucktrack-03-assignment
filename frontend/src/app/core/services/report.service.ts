import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ReportFormat = 'Excel' | 'Pdf';

@Service()
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/reports/trips`;

  exportTrips(
    from: string,
    to: string,
    format: ReportFormat,
  ): Observable<Blob> {
    const params = new HttpParams()
      .set('from', from)
      .set('to', to)
      .set('format', format);

    return this.http.get(this.apiUrl, {
      params,
      responseType: 'blob',
    });
  }
}