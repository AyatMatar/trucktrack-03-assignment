import { Service, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export interface LiveTruck {
  tripId: number;
  tripReference: string;
  truckId: number | null;
  truckPlate: string | null;
  driverName: string | null;
  latitude: number | null;
  longitude: number | null;
  speedKmh: number | null;
  lastUpdatedAt: string | null;
}

export interface LiveAlert {
  id: number;
  tripId: number;
  truckId: number;
  truckPlate: string;
  type: 'Speeding' | 'RestrictedZone';
  message: string;
  latitude: number;
  longitude: number;
  status: string;
  createdAt: string;
}

export interface LivePing {
  id: number;
  tripId: number;
  truckId: number;
  truckPlate: string;
  driverName: string;
  latitude: number;
  longitude: number;
  speedKmh: number;
  recordedAt: string;
}

@Service()
export class LiveMapService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private connection?: signalR.HubConnection;

  readonly trucks = signal<LiveTruck[]>([]);
  readonly alerts = signal<LiveAlert[]>([]);

  loadSnapshot() {
    this.http
      .get<{ trucks: LiveTruck[]; openAlerts: LiveAlert[] }>(`${environment.apiUrl}/live/snapshot`)
      .subscribe((s) => {
        this.trucks.set(s.trucks);
        this.alerts.set(s.openAlerts);
      });
  }

  async connect() {
    if (this.connection) return;

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(`${environment.hubUrl}/hubs/location`, {
        accessTokenFactory: () => this.auth.getToken() ?? '',
      })
      .withAutomaticReconnect()
      .build();

    this.connection.on('LocationPingReceived', (p: LivePing) => {
      this.trucks.update((list) =>
        list.map((t) =>
          t.truckId === p.truckId
            ? { ...t, latitude: p.latitude, longitude: p.longitude,
                speedKmh: p.speedKmh, lastUpdatedAt: p.recordedAt }
            : t,
        ),
      );
    });

    this.connection.on('AlertCreated', (a: LiveAlert) => {
      this.alerts.update((list) => [a, ...list]);
    });

    await this.connection.start();
  }

  async disconnect() {
    await this.connection?.stop();
    this.connection = undefined;
  }
}