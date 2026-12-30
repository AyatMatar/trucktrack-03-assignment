import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LiveAlert, LiveMapService, LiveTruck } from '../../core/services/live-map.service';
import { ZoneService } from '../../core/services/zone.service';
import { TripService } from '../../core/services/trip.service';
import { ZoneResponse, ZoneType } from '../../core/models/zone.models';
import { TripDetailsResponse, TripStopDetail } from '../../core/models/trip.models';

const ROUTE_COLOR = '#0b1730';
const ALERT_COLOR = '#d23b4b';
const SPEED_LIMIT = 90;
const SPEED_POINTS = 60;

const ZONE_COLORS: Record<ZoneType, string> = {
  Restricted: '#d23b4b',
  Delivery: '#13795b',
  Warehouse: '#5b6b85',
};

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-live-map',
  templateUrl: './live-map.html',
  styleUrls: ['../../shared/styles/admin-page.css', './live-map.css'],
})
export class LiveMap implements OnDestroy {
  readonly live = inject(LiveMapService);
  private readonly zoneService = inject(ZoneService);
  private readonly tripService = inject(TripService);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');

  private L: any;
  private map: any;
  private truckMarkers = new Map<number, any>();
  private selectionLayer: any;
  private fittedTripId: number | null = null;
  private requested = new Set<number>();
  private destroyed = false;

  // the trip of each truck on the road (stops, route and alerts), loaded once per trip
  readonly details = signal(new Map<number, TripDetailsResponse>());
  readonly selectedTripId = signal<number | null>(null);
  private autoOpened = false;
  // the alert shown on the map from the side list
  readonly focusedAlertId = signal<number | null>(null);

  // trucks that have a position, for the side list
  readonly trucks = computed(() =>
    this.live.trucks().filter((t) => t.truckId != null && t.latitude != null && t.longitude != null),
  );

  // trips that have at least one Open alert section 6.2: red markers
  readonly alertTrips = computed(
    () => new Set(this.live.alerts().filter((a) => a.status === 'Open').map((a) => a.tripId)),
  );

  readonly selectedTruck = computed(
    () => this.trucks().find((t) => t.tripId === this.selectedTripId()) ?? null,
  );

  // speed line of the selected trip from its latest saved positions
  readonly speedChart = computed(() => {
    const id = this.selectedTripId();
    const trip = id === null ? undefined : this.details().get(id);
    const points = [...(trip?.routeTravelled ?? [])]
      .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
      .slice(-SPEED_POINTS);
    if (points.length < 2) return null;

    const max = Math.max(...points.map((p) => p.speedKmh));
    const top = Math.max(SPEED_LIMIT + 20, max + 10);
    const y = (speed: number) => 90 - (speed / top) * 80;
    const step = 300 / (points.length - 1);
    const coords = points.map((p, i) => ({ x: i * step, y: y(p.speedKmh), speed: p.speedKmh }));
    const line = coords.map((c, i) => `${i ? 'L' : 'M'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');

    return {
      line,
      area: `${line} L300 90 L0 90 Z`,
      limitY: y(SPEED_LIMIT),
      overs: coords.filter((c) => c.speed > SPEED_LIMIT),
      max: Math.round(max),
      count: points.length,
      start: points[0].recordedAt,
      end: points[points.length - 1].recordedAt,
    };
  });

  constructor() {
    afterNextRender(async () => {
      const mod: any = await import('leaflet');
      if (this.destroyed) return;

      this.L = mod.default ?? mod;
      this.map = this.L.map(this.mapEl().nativeElement).setView([31.95, 35.91], 11);
      this.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(this.map);
      this.selectionLayer = this.L.layerGroup().addTo(this.map);

      // zones do not move so they are loaded and drawn once  referring section 6.2
      this.loadZones();

      this.live.loadSnapshot();
      await this.live.connect();
      this.draw();
    });

    effect(() => {
      this.live.trucks();
      this.live.alerts();
      this.selectedTripId();
      this.draw();
    });

    // open the first truck on the road when the page loads, so its route shows right away;
    // only once, so closing it later keeps it closed
    effect(() => {
      const first = this.trucks()[0];
      if (!this.autoOpened && first) {
        this.autoOpened = true;
        this.selectedTripId.set(first.tripId);
      }
    });

    // load the trip of every truck on the road, once
    effect(() => {
      for (const t of this.trucks()) this.loadTrip(t.tripId);
    });

    // redraw the selected route when the selection, its trip or the truck's position changes
    effect(() => {
      this.selectedTripId();
      this.details();
      this.selectedTruck();
      this.drawSelection();
    });
  }

  select(t: LiveTruck): void {
    const open = this.selectedTripId() === t.tripId;
    this.selectedTripId.set(open ? null : t.tripId);
    this.fittedTripId = null;
  }

  focusAlert(a: LiveAlert): void {
    if (!this.map) return;
    this.focusedAlertId.set(a.id);
    this.map.flyTo([a.latitude, a.longitude], 14);
    this.L.popup()
      .setLatLng([a.latitude, a.longitude])
      .setContent(this.popup([a.type === 'RestrictedZone' ? 'Restricted zone' : 'Speeding', a.truckPlate, a.message]))
      .on('remove', () => {
        if (this.focusedAlertId() === a.id) this.focusedAlertId.set(null);
      })
      .openOn(this.map);
  }

  // how long ago, so a new alert is told apart from an old one at a glance
  ago(iso: string): string {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  sortedStops(trip: TripDetailsResponse): TripStopDetail[] {
    return [...trip.stops].sort((a, b) => a.sequence - b.sequence);
  }

  firstStop(trip: TripDetailsResponse): TripStopDetail | undefined {
    return this.sortedStops(trip)[0];
  }

  lastStop(trip: TripDetailsResponse): TripStopDetail | undefined {
    const stops = this.sortedStops(trip);
    return stops[stops.length - 1];
  }

  private loadTrip(tripId: number): void {
    if (this.requested.has(tripId)) return;
    this.requested.add(tripId);

    this.tripService.getDetails(tripId).subscribe({
      next: (trip) => this.details.update((map) => new Map(map).set(tripId, trip)),
      // allow another try next time the list changes
      error: () => this.requested.delete(tripId),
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
      const color = ZONE_COLORS[z.type] ?? '#5b6b85';

      this.L.circle([z.latitude, z.longitude], {
        radius: z.radiusMeters,
        color,
        fillColor: color,
        fillOpacity: 0.15,
        weight: 2,
      })
        .addTo(this.map)
        .bindPopup(this.popup([z.name, z.type + ' zone']))
        // keeping zones under the truck markers so trucks stay clickable
        .bringToBack();
    }
  }

  // the selected trip on the map: route travelled, stops and its alerts
  private drawSelection(): void {
    if (!this.map || !this.L || !this.selectionLayer) return;
    this.selectionLayer.clearLayers();

    const id = this.selectedTripId();
    const trip = id === null ? undefined : this.details().get(id);
    if (!trip) return;

    const route: [number, number][] = [...trip.routeTravelled]
      .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
      .map((p) => [p.latitude, p.longitude]);

    // the live position keeps the line up to date between page loads
    const truck = this.selectedTruck();
    if (truck?.latitude != null && truck.longitude != null) route.push([truck.latitude, truck.longitude]);

    if (route.length > 1) {
      this.L.polyline(route, { color: ROUTE_COLOR, weight: 4, opacity: 0.9, dashArray: '1 9', lineCap: 'round' }).addTo(
        this.selectionLayer,
      );
    }

    for (const s of this.sortedStops(trip)) {
      this.L.circleMarker([s.latitude, s.longitude], {
        radius: 7,
        color: '#0b1730',
        weight: 3,
        fillColor: s.arrivedAt ? '#13795b' : '#fff',
        fillOpacity: 1,
      })
        .addTo(this.selectionLayer)
        .bindPopup(this.popup([s.zoneName, s.arrivedAt ? 'Arrived' : 'Not reached yet']));
    }

    for (const a of trip.alerts) {
      this.L.circleMarker([a.latitude, a.longitude], {
        radius: 6,
        color: '#fff',
        weight: 2,
        fillColor: ALERT_COLOR,
        fillOpacity: 1,
      })
        .addTo(this.selectionLayer)
        .bindPopup(this.popup([a.type === 'RestrictedZone' ? 'Restricted zone' : 'Speeding', a.message]));
    }

    // zoom to the trip once when it is picked, not on every new position
    if (this.fittedTripId !== trip.id) {
      const bounds = [...route, ...trip.stops.map((s) => [s.latitude, s.longitude] as [number, number])];
      if (bounds.length) this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      this.fittedTripId = trip.id;
    }
  }

  // Popup content built from text nodes, so names from the database are never read as HTML.
  private popup(lines: string[], alertLine?: string): HTMLElement {
    const box = document.createElement('div');
    lines.forEach((text, i) => {
      const line = document.createElement(i === 0 ? 'strong' : 'span');
      line.textContent = text;
      line.className = i === 0 ? 'pop-title' : '';
      box.append(line);
      if (i > 0) box.append(document.createElement('br'));
    });
    if (alertLine) {
      const line = document.createElement('span');
      line.className = 'pop-alert';
      line.textContent = alertLine;
      box.append(line);
    }
    return box;
  }

  // a pin with a truck icon: blue, or red when the trip has an Open alert (section 6.2)
  private truckIcon(hasOpenAlert: boolean, selected: boolean): any {
    const classes = 'truck-pin' + (hasOpenAlert ? ' alert' : '') + (selected ? ' selected' : '');
    return this.L.divIcon({
      className: '',
      html: `<span class="${classes}"><i class="bi bi-truck"></i></span>`,
      iconSize: [36, 44],
      iconAnchor: [18, 44],
      popupAnchor: [0, -40],
      tooltipAnchor: [16, -26],
    });
  }

  private draw(): void {
    if (!this.map || !this.L) return;

    const tripsWithOpenAlert = this.alertTrips();
    const selectedTripId = this.selectedTripId();
    const activeTruckIds = new Set<number>();

    for (const t of this.live.trucks()) {
      if (t.truckId == null || t.latitude == null || t.longitude == null) continue;
      activeTruckIds.add(t.truckId);

      const hasOpenAlert = tripsWithOpenAlert.has(t.tripId);
      const selected = t.tripId === selectedTripId;
      const iconKey = `${hasOpenAlert}-${selected}`;

      const pos: [number, number] = [t.latitude, t.longitude];
      const updated = t.lastUpdatedAt ? new Date(t.lastUpdatedAt).toLocaleTimeString() : '-';
      const content = this.popup(
        [t.truckPlate ?? 'Truck', t.driverName ?? 'No driver', `${t.speedKmh ?? 0} km/h`, `Updated ${updated}`],
        hasOpenAlert ? 'Open alert' : undefined,
      );
      const label = this.popup([t.truckPlate ?? 'Truck', `${t.speedKmh ?? 0} km/h`]);

      let marker = this.truckMarkers.get(t.truckId);
      if (!marker) {
        marker = this.L.marker(pos, { icon: this.truckIcon(hasOpenAlert, selected) }).addTo(this.map).bindPopup(content);
        const m = marker;
        // a click on the marker opens the same truck in the side list
        m.on('click', () => {
          if (this.selectedTripId() !== m.tripId) {
            this.selectedTripId.set(m.tripId);
            this.fittedTripId = null;
          }
        });
        // the label and the popup never cover each other
        m.on('popupopen', () => m.closeTooltip());
        m.on('popupclose', () => m.labelPermanent && m.openTooltip());
        this.truckMarkers.set(t.truckId, m);
      } else {
        marker.setLatLng(pos).setPopupContent(content);
        if (marker.iconKey !== iconKey) marker.setIcon(this.truckIcon(hasOpenAlert, selected));
      }
      marker.iconKey = iconKey;
      marker.tripId = t.tripId;
      marker.setZIndexOffset(selected ? 1000 : 0);

      // plate and speed always shown next to the selected truck, on hover for the others
      if (marker.labelPermanent !== selected || !marker.getTooltip()) {
        marker.unbindTooltip().bindTooltip(label, { permanent: selected, direction: 'right', className: 'truck-label' });
        marker.labelPermanent = selected;
      } else {
        marker.setTooltipContent(label);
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
