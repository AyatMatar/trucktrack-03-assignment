import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationResponse } from '../models/notification.models';

@Service()
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Notifications`;

  getMine(
    unreadOnly = false,
    take = 20,
  ): Observable<NotificationResponse[]> {
    const params = new HttpParams()
      .set('unreadOnly', unreadOnly)
      .set('take', take);

    return this.http.get<NotificationResponse[]>(this.apiUrl, {
      params,
    });
  }

  getUnreadCount(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/unread-count`);
  }

  markAsRead(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/read`, {});
  }
}
