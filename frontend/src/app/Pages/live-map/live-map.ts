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

@Component({
  imports: [DatePipe],
  selector: 'app-live-map',
  templateUrl: './live-map.html',
  styleUrl: './live-map.css',
})
export class LiveMap implements OnDestroy {
  readonly live = inject(LiveMapService);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');

  private L: any;
  private map: any;
  private truckMarkers = new Map<number, any>();
  private alertMarkers = new Map<number, any>();

  constructor() {
    afterNextRender(async () => {
      const mod: any = await import('leaflet');
      this.L = mod.default ?? mod;
      this.map = this.L.map(this.mapEl().nativeElement).setView([31.95, 35.93], 9);
      this.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(this.map);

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

  private draw(): void {
    if (!this.map || !this.L) return;

    const activeTruckIds = new Set<number>();

    for (const t of this.live.trucks()) {
      if (t.truckId == null || t.latitude == null || t.longitude == null) continue;
      activeTruckIds.add(t.truckId);

      const pos: [number, number] = [t.latitude, t.longitude];
      const updated = t.lastUpdatedAt ? new Date(t.lastUpdatedAt).toLocaleTimeString() : '-';
      const label = `${t.truckPlate ?? ''} | ${t.driverName ?? ''} | ${t.speedKmh ?? 0} km/h | Updated ${updated}`;
      const m = this.truckMarkers.get(t.truckId);
      if (m) {
        m.setLatLng(pos).setPopupContent(label);
      } else {
        this.truckMarkers.set(
          t.truckId,
          this.L.circleMarker(pos, { radius: 9, color: '#1a56db' })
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

    for (const a of this.live.alerts()) {
      if (this.alertMarkers.has(a.id)) continue;
      this.alertMarkers.set(
        a.id,
        this.L.circleMarker([a.latitude, a.longitude], { radius: 12, color: 'red' })
          .addTo(this.map)
          .bindPopup(`${a.type}: ${a.message}`),
      );
    }
  }

  ngOnDestroy(): void {
    this.live.disconnect();
    this.map?.remove();
  }
}
