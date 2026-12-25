import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { LiveMapService } from '../../core/services/live-map.service';
import { ZoneService } from '../../core/services/zone.service';
import { ZoneResponse, ZoneType } from '../../core/models/zone.models';

const TRUCK_COLOR = '#1a56db';
const TRUCK_ALERT_COLOR = '#dc3545';

const ZONE_COLORS: Record<ZoneType, string> = {
  Restricted: '#dc3545',
  Delivery: '#198754',
  Warehouse: '#6c757d',
};

@Component({
  imports: [DatePipe],
  selector: 'app-live-map',
  templateUrl: './live-map.html',
  styleUrl: './live-map.css',
})
export class LiveMap implements OnDestroy {
  readonly live = inject(LiveMapService);
  private readonly zoneService = inject(ZoneService);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');

  private L: any;
  private map: any;
  private truckMarkers = new Map<number, any>();
  private destroyed = false;

  constructor() {
    afterNextRender(async () => {
      const mod: any = await import('leaflet');
      if (this.destroyed) return;

      this.L = mod.default ?? mod;
      this.map = this.L.map(this.mapEl().nativeElement).setView([31.95, 35.93], 9);
      this.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(this.map);

      // zones do not move so they are loaded and drawn once  referring section 6.2
      this.loadZones();

      this.live.loadSnapshot();
      await this.live.connect();
      this.draw();
    });

    effect(() => {
      this.live.trucks();
      this.live.alerts();
      this.draw();
    });
  }

  private loadZones(page = 1, collected: ZoneResponse[] = []): void {
    this.zoneService.getAll(page, 50).subscribe({
      next: (result) => {
        const zones = [...collected, ...result.items];

        if (page < result.totalPages) {
          this.loadZones(page + 1, zones);
        } else {
          this.drawZones(zones);
        }
      },
      error: () => console.error('Could not load zones for the live map.'),
    });
  }

  private drawZones(zones: ZoneResponse[]): void {
    if (!this.map || !this.L || this.destroyed) return;

    for (const z of zones) {
      const color = ZONE_COLORS[z.type] ?? '#6c757d';

      this.L.circle([z.latitude, z.longitude], {
        radius: z.radiusMeters,
        color,
        fillColor: color,
        fillOpacity: 0.15,
        weight: 2,
      })
        .addTo(this.map)
        .bindPopup(`${z.name} (${z.type})`)
        // keeping zones under the truck markers so trucks stay clickable
        .bringToBack();
    }
  }

  private draw(): void {
    if (!this.map || !this.L) return;

    // trips that have at least one Open alert section 6.2: red markers
    const tripsWithOpenAlert = new Set(
      this.live
        .alerts()
        .filter((a) => a.status === 'Open')
        .map((a) => a.tripId),
    );

    const activeTruckIds = new Set<number>();

    for (const t of this.live.trucks()) {
      if (t.truckId == null || t.latitude == null || t.longitude == null) continue;
      activeTruckIds.add(t.truckId);

      const hasOpenAlert = tripsWithOpenAlert.has(t.tripId);
      const color = hasOpenAlert ? TRUCK_ALERT_COLOR : TRUCK_COLOR;

      const pos: [number, number] = [t.latitude, t.longitude];
      const updated = t.lastUpdatedAt ? new Date(t.lastUpdatedAt).toLocaleTimeString() : '-';
      const label =
        `${t.truckPlate ?? ''} | ${t.driverName ?? ''} | ${t.speedKmh ?? 0} km/h | Updated ${updated}` +
        (hasOpenAlert ? ' | Open alert' : '');

      const m = this.truckMarkers.get(t.truckId);
      if (m) {
        m.setLatLng(pos).setPopupContent(label).setStyle({ color, fillColor: color });
      } else {
        this.truckMarkers.set(
          t.truckId,
          this.L.circleMarker(pos, { radius: 9, color, fillColor: color, fillOpacity: 0.6 })
            .addTo(this.map)
            .bindPopup(label),
        );
      }
    }

    // trips that ended I will remove their markers
    for (const [truckId, marker] of this.truckMarkers) {
      if (!activeTruckIds.has(truckId)) {
        marker.remove();
        this.truckMarkers.delete(truckId);
      }
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.live.disconnect();
    this.map?.remove();
  }
}
