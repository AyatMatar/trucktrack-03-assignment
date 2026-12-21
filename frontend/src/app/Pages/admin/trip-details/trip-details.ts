import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  OnDestroy,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, switchMap, of, catchError } from 'rxjs';
import type * as L from 'leaflet';

import { TripDetailsResponse } from '../../../core/models/trip.models';
import { TripService } from '../../../core/services/trip.service';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-trip-details',
  templateUrl: './trip-details.html',
  styleUrl: './trip-details.css',
})
export class TripDetails implements OnInit, OnDestroy {
  private readonly tripService = inject(TripService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly trip = signal<TripDetailsResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly mapError = signal('');

  private readonly mapEl =
    viewChild.required<ElementRef<HTMLDivElement>>('map');

  private leaflet?: typeof L;
  private map?: L.Map;
  private routeLayer?: L.LayerGroup;
  private destroyed = false;

  constructor() {
    afterNextRender(async () => {
      try {
        const leaflet = await import('leaflet');

        if (this.destroyed) return;

        this.leaflet = leaflet;

        this.map = leaflet
          .map(this.mapEl().nativeElement)
          .setView([31.95, 35.93], 9);

        leaflet.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            attribution: '&copy; OpenStreetMap contributors',
          },
        ).addTo(this.map);

        this.routeLayer = leaflet.layerGroup().addTo(this.map);

        this.drawRoute();
      } catch {
        if (!this.destroyed) {
          this.mapError.set('Failed to initialize the map.');
        }
      }
    });

   effect(() => {
  const trip = this.trip();

  if (trip) {
    requestAnimationFrame(() => {
      if (!this.destroyed) {
        this.drawRoute();
      }
    });
  }
  });
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = Number(params.get('id'));

          this.trip.set(null);
          this.error.set('');
          this.loading.set(true);

          if (!Number.isInteger(id) || id <= 0) {
            this.error.set('Invalid trip ID.');
            this.loading.set(false);
            return of(null);
          }

          return this.tripService.getDetails(id).pipe(
            catchError((err) => {
              this.error.set(
                err.status === 404
                  ? 'Trip not found.'
                  : 'Failed to load trip details.',
              );

              return of(null);
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.trip.set(response);
      });
  }

  private drawRoute(): void {
    if (!this.map || !this.leaflet || !this.routeLayer) {
      return;
    }

    this.routeLayer.clearLayers();
    this.map.invalidateSize();

    const points = [...(this.trip()?.routeTravelled ?? [])]
      .sort(
        (a, b) =>
          new Date(a.recordedAt).getTime() -
          new Date(b.recordedAt).getTime(),
      );

    if (points.length === 0) {
      this.map.setView([31.95, 35.93], 9);
      return;
    }

    const positions: L.LatLngTuple[] = points.map(
      (point) => [point.latitude, point.longitude],
    );

    if (positions.length > 1) {
      this.leaflet.polyline(positions, {
        color: '#1a56db',
        weight: 4,
      }).addTo(this.routeLayer);
    }

    this.leaflet.circleMarker(positions[0], {
      radius: 7,
      color: 'green',
      fillOpacity: 1,
    })
      .bindPopup('Start of recorded route')
      .addTo(this.routeLayer);

    this.leaflet.circleMarker(
      positions[positions.length - 1],
      {
        radius: 8,
        color: '#1a56db',
        fillOpacity: 1,
      },
    )
      .bindPopup('Last recorded position')
      .addTo(this.routeLayer);

    this.map.fitBounds(
      this.leaflet.latLngBounds(positions),
      {
        padding: [25, 25],
        maxZoom: 16,
      },
    );
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.map?.remove();
  }
}