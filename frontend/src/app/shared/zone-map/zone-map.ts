import { Component,
  ElementRef,
  DestroyRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  viewChild,
  signal, } from '@angular/core';
import type * as Leaflet from 'leaflet';
import { ZoneResponse } from '../../core/models/zone.models';

@Component({
  imports: [],
  selector: 'app-zone-map',
  styleUrl: './zone-map.css',
  templateUrl: './zone-map.html',
})
export class ZoneMap {
  latitude = input<number | null>(null);
  longitude = input<number | null>(null);
  radiusMeters = input<number | null>(null);

  zones = input<ZoneResponse[]>([]);
  editable = input(false);

  centerPicked = output<{
    latitude: number;
    longitude: number;
  }>();

  private readonly mapContainer =
    viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  private readonly destroyRef = inject(DestroyRef);

  private leaflet?: typeof Leaflet;
  private map?: Leaflet.Map;
  private layers?: Leaflet.LayerGroup;

  private mapReady = signal(false);
  mapError = signal('');

  constructor() {
    afterNextRender(async () => {
      try {
        const L = await import('leaflet');

        if (this.destroyRef.destroyed) return;

        this.leaflet = L;

        this.map = L.map(this.mapContainer().nativeElement)
          .setView([31.95, 35.93], 10);

        L.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
          }
        ).addTo(this.map);

        this.layers = L.layerGroup().addTo(this.map);

        this.map.on('click', (event: Leaflet.LeafletMouseEvent) => {
          if (!this.editable()) return;

          this.centerPicked.emit({
            latitude: event.latlng.lat,
            longitude: event.latlng.lng,
          });
        });

        this.mapReady.set(true);
      } catch {
        this.mapError.set('Failed to initialize map.');
      }
    });

    effect(() => {
      const latitude = this.latitude();
      const longitude = this.longitude();
      const radius = this.radiusMeters();
      const zones = this.zones();
      const editable = this.editable();

      if (!this.mapReady()) return;

      this.drawZones(latitude, longitude, radius, zones, editable);
    });

    this.destroyRef.onDestroy(() => {
      this.map?.remove();
    });
  }

  private drawZones(
    latitude: number | null,
    longitude: number | null,
    radius: number | null,
    zones: ZoneResponse[],
    editable: boolean
  ): void {
    const L = this.leaflet;
    const map = this.map;
    const layers = this.layers;

    if (!L || !map || !layers) return;

    layers.clearLayers();
    const bounds = L.latLngBounds([]);

    for (const zone of zones) {
      const circle = L.circle(
        [zone.latitude, zone.longitude],
        {
          radius: zone.radiusMeters,
          color: '#198754',
          fillOpacity: 0.2,
        }
      ).addTo(layers);

      const label = document.createElement('span');
      label.textContent = zone.name;

      circle.bindTooltip(label);
      bounds.extend(circle.getBounds());
    }

    if (editable && latitude !== null && longitude !== null) {
      L.circleMarker([latitude, longitude], {
        radius: 6,
        color: '#0d6efd',
        fillOpacity: 1,
      }).addTo(layers);

      if (radius !== null && radius > 0) {
        L.circle([latitude, longitude], {
          radius: radius,
          color: '#0d6efd',
          fillOpacity: 0.2,
        }).addTo(layers);
      }
    }

    if (!editable && bounds.isValid()) {
  map.fitBounds(bounds, {
    padding: [20, 20],
    maxZoom: 15,
  });
}
  }
}
