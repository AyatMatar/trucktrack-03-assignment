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

export type LiveStatus = 'connecting' | 'live' | 'reconnecting' | 'offline';

@Service()
export class LiveMapService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private connection?: signalR.HubConnection;
  private refreshTimer?: ReturnType<typeof setInterval>;

  readonly trucks = signal<LiveTruck[]>([]);
  readonly alerts = signal<LiveAlert[]>([]);
  readonly status = signal<LiveStatus>('offline');

  loadSnapshot() {
    this.http
      .get<{ trucks: LiveTruck[]; openAlerts: LiveAlert[] }>(`${environment.apiUrl}/live/snapshot`)
      .subscribe((s) => {
        this.trucks.set(s.trucks);
        this.alerts.set(s.openAlerts);
      });
  }

  // for trucks only finished trips drop out of the snapshot so their markers go away..
  refreshTrucks() {
    this.http
      .get<{ trucks: LiveTruck[] }>(`${environment.apiUrl}/live/snapshot`)
      .subscribe((s) => this.trucks.set(s.trucks));
  }

  async connect() {
    if (this.connection) return;

    this.status.set('connecting');

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(`${environment.hubUrl}/hubs/location`, {
        accessTokenFactory: () => this.auth.getToken() ?? '',
      })
      .withAutomaticReconnect()
      .build();

    this.connection.on('LocationPingReceived', (p: LivePing) => {
      this.trucks.update((list) => {
        const known = list.some((t) => t.truckId === p.truckId);

        // a trip started after the page opened I add its truck
        if (!known) {
          return [
            ...list,
            {
              tripId: p.tripId,
              tripReference: '',
              truckId: p.truckId,
              truckPlate: p.truckPlate,
              driverName: p.driverName,
              latitude: p.latitude,
              longitude: p.longitude,
              speedKmh: p.speedKmh,
              lastUpdatedAt: p.recordedAt,
            },
          ];
        }

        return list.map((t) =>
          t.truckId === p.truckId
            ? {
                ...t,
                latitude: p.latitude,
                longitude: p.longitude,
                speedKmh: p.speedKmh,
                lastUpdatedAt: p.recordedAt,
              }
            : t,
        );
      });
    });

    this.connection.on('AlertCreated', (a: LiveAlert) => {
      this.alerts.update((list) => [a, ...list]);
    });

    // connection state for the Live Reconnecting badge
    this.connection.onreconnecting(() => this.status.set('reconnecting'));
    this.connection.onreconnected(() => {
      this.status.set('live');
      this.refreshTrucks(); // catch up on what was missed while disconnected
    });
    this.connection.onclose(() => this.status.set('offline'));

    try {
      await this.connection.start();
    } catch (e) {
      this.status.set('offline');
      throw e;
    }
    this.status.set('live');

    // referesh the map every 30 seconds..
    this.refreshTimer = setInterval(() => this.refreshTrucks(), 30000);
  }

  async disconnect() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = undefined;
    }
    await this.connection?.stop();
    this.connection = undefined;
    this.status.set('offline');
  }
}
