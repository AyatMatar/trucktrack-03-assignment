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

  readonly steps = ['Planned', 'Dispatched', 'In transit', 'Delivered'];

  // index of the current step; Delivered and Completed count as all steps done
  stepIndex(status: TripTrackingStatus): number {
    const order: Record<TripTrackingStatus, number> = {
      Planned: 0, Dispatched: 1, InTransit: 2, Delivered: 4, Completed: 4, Cancelled: -1,
    };
    return order[status];
  }

  statusLabel(status: TripTrackingStatus): string {
    return status === 'InTransit' ? 'In transit' : status;
  }

  headline(status: TripTrackingStatus): string {
    const text: Record<TripTrackingStatus, string> = {
      Planned: 'Scheduled', Dispatched: 'Getting ready', InTransit: 'On the way',
      Delivered: 'Delivered', Completed: 'Delivered', Cancelled: 'Cancelled',
    };
    return text[status];
  }

  message(status: TripTrackingStatus): string {
    const text: Record<TripTrackingStatus, string> = {
      Planned: 'Your delivery is planned and will leave soon.',
      Dispatched: 'A truck and a driver are assigned to your delivery.',
      InTransit: 'Your delivery is on the road. Follow the truck on the map.',
      Delivered: 'Your delivery has arrived.',
      Completed: 'Your delivery has arrived and the trip is complete.',
      Cancelled: 'This delivery was cancelled. Please contact the sender for more details.',
    };
    return text[status];
  }

  tone(status: TripTrackingStatus): string {
    if (status === 'Cancelled') return 'red';
    return status === 'Delivered' || status === 'Completed' ? 'green' : 'blue';
  }

  arrivedCount(data: PublicTripTracking): number {
    return data.stops.filter((stop) => !!stop.arrivedAt).length;
  }

  ago(value: string): string {
    const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
    if (minutes < 1) return 'just now';
    if (minutes < 60) return minutes + ' min ago';
    const hours = Math.round(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    const days = Math.round(hours / 24);
    return days + (days === 1 ? ' day ago' : ' days ago');
  }

  // popup content built from text nodes, so names are never read as HTML
  private popup(title: string, line: string): HTMLElement {
    const box = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = title;
    box.append(strong, document.createElement('br'), line);
    return box;
  }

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
        scrollWheelZoom: false,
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

    for (const stop of data.stops) {
      if (stop.latitude == null || stop.longitude == null) {
        continue;
      }

      const stopPoint: Leaflet.LatLngTuple = [stop.latitude, stop.longitude];
      bounds.push(stopPoint);

      const icon = L.divIcon({
        className: '',
        html: `<span class="stop-pin${stop.arrivedAt ? ' done' : ''}">${stop.sequence}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker(stopPoint, { icon })
        .bindPopup(this.popup(stop.name, stop.arrivedAt ? 'Arrived' : 'Stop ' + stop.sequence))
        .addTo(this.markersLayer);
    }

    if (data.lastPosition) {
      const truckPoint: Leaflet.LatLngTuple = [
        data.lastPosition.latitude,
        data.lastPosition.longitude,
      ];
      bounds.push(truckPoint);

      const icon = L.divIcon({
        className: '',
        html: '<span class="truck-pin"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h12v10H2z"></path><path d="M14 9.5h4l3.5 3.5v3H14"></path><circle cx="6" cy="17.5" r="2"></circle><circle cx="17.5" cy="17.5" r="2"></circle></svg></span>',
        iconSize: [38, 46],
        iconAnchor: [19, 46],
        popupAnchor: [0, -42],
      });

      L.marker(truckPoint, { icon, zIndexOffset: 1000 })
        .bindPopup(this.popup('Truck', 'Updated ' + this.ago(data.lastPosition.recordedAt)))
        .addTo(this.markersLayer);
    }

    if (bounds.length === 1) {
      this.map.setView(bounds[0], 13);
    } else if (bounds.length > 1) {
      this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    setTimeout(() => {
      this.map?.invalidateSize();
    }, 0);
  }
}