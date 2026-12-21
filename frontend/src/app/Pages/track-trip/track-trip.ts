import { DatePipe, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  PLATFORM_ID,
  effect,
  inject,
  signal,
  viewChild,
  
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import type * as Leaflet from 'leaflet';
import { TrackTripService } from '../../core/services/track-trip.service';

export type TripTrackingStatus =
  | 'Planned'
  | 'Dispatched'
  | 'InTransit'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export interface TripStopTracking {
  sequence: number;
  name: string;
  latitude: number;
  longitude: number;
  arrivedAt: string | null;
}

export interface TruckLastPosition {
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export interface PublicTripTracking {
  status: TripTrackingStatus;
  expectedArrival: string | null;
  stops: TripStopTracking[];
  lastPosition: TruckLastPosition | null;
}

@Component({
  imports: [DatePipe],
  selector: 'app-track-trip',
  styleUrl: './track-trip.css',
  templateUrl: './track-trip.html',
})
export class TrackTrip implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly trackingService = inject(TrackTripService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly mapContainer = viewChild<ElementRef<HTMLElement>>('mapContainer');

  private leaflet: typeof Leaflet | null = null;
  private map: Leaflet.Map | null = null;
  private markersLayer: Leaflet.LayerGroup | null = null;

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly tracking = signal<PublicTripTracking | null>(null);

  constructor() {
    effect(() => {
      const data = this.tracking();
      const containerEl = this.mapContainer()?.nativeElement;

      if (!isPlatformBrowser(this.platformId) || !data || !containerEl) {
        return;
      }

      void this.renderMap(containerEl, data);
    });

    this.destroyRef.onDestroy(() => {
      this.map?.remove();
      this.map = null;
      this.markersLayer = null;
    });
  }

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token')?.trim();

    if (!token) {
      this.loading.set(false);
      this.errorMessage.set('Invalid tracking link.');
      return;
    }

    this.trackingService
      .getTrackingByToken(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.tracking.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(
            err.status === 404 || err.status === 410
              ? 'This tracking link has expired or is not valid.'
              : 'Unable to load tracking information right now.',
          );
        },
      });
  }

  private async renderMap(containerEl: HTMLElement, data: PublicTripTracking): Promise<void> {
    if (!this.leaflet) {
      this.leaflet = await import('leaflet');
    }

    const L = this.leaflet;

    if (!this.map) {
      this.map = L.map(containerEl, {
        center: [31.9539, 35.9106],
        zoom: 7,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(this.map);

      this.markersLayer = L.layerGroup().addTo(this.map);
    }

    if (!this.markersLayer) {
      return;
    }

    this.markersLayer.clearLayers();
    const bounds: Leaflet.LatLngTuple[] = [];

    if (data.lastPosition) {
      const truckPoint: Leaflet.LatLngTuple = [
        data.lastPosition.latitude,
        data.lastPosition.longitude,
      ];
      bounds.push(truckPoint);

      L.circleMarker(truckPoint, {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: '#3b82f6',
        fillOpacity: 1,
      })
        .bindPopup('Truck Last Position')
        .addTo(this.markersLayer);
    }

    for (const stop of data.stops) {
      if (stop.latitude == null || stop.longitude == null) {
        continue;
      }

      const stopPoint: Leaflet.LatLngTuple = [stop.latitude, stop.longitude];
      bounds.push(stopPoint);

      L.circleMarker(stopPoint, {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#22c55e',
        fillOpacity: 0.95,
      })
        .bindPopup(`#${stop.sequence} ${stop.name}`)
        .addTo(this.markersLayer);
    }

    if (bounds.length === 1) {
      this.map.setView(bounds[0], 13);
    } else if (bounds.length > 1) {
      this.map.fitBounds(bounds, { padding: [32, 32] });
    }

    setTimeout(() => {
      this.map?.invalidateSize();
    }, 0);
  }
}