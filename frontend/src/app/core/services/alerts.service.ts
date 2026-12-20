import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type AlertStatus = 'Open' | 'Acknowledged' | 'Resolved';
export type AlertType = 'Speeding' | 'RestrictedZone';

export interface AlertItem {
  id: number;
  tripId: number;
  tripReference: string;
  truckPlate: string | null;
  type: AlertType;
  message: string;
  latitude: number;
  longitude: number;
  status: AlertStatus;
  createdAt: string;
  handledByName: string | null;
  resolutionNote: string | null;
}

export interface AlertsPage {
  items: AlertItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

@Service()
export class AlertsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/alerts`;

getAlerts(status: AlertStatus | '', page = 1, pageSize = 20) {

    const params: Record<string, string | number> = {
      page,
      pageSize
    };

    if (status) {
      params['status'] = status;
    }

    return this.http.get<AlertsPage>(
      this.baseUrl,
      { params }
    );
  }

  // Acknowledge alert
  acknowledge(id: number, text: string) {

    return this.http.post(
      `${this.baseUrl}/${id}/acknowledge`,
      {
        note: text
      }
    );
  }

  // Resolve alert
  resolve(id: number, resolutionNote: string) {

    return this.http.post(
      `${this.baseUrl}/${id}/resolve`,
      {
        resolutionNote: resolutionNote
      }
    );
  }
}
