import {
  Component,
  computed,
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
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, switchMap, of, catchError } from 'rxjs';
import type * as L from 'leaflet';

import { TripDetailsResponse, RoutePoint } from '../../../core/models/trip.models';
import { Subscription } from 'rxjs';
import { TruckResponse } from '../../../core/models/truck.models';
import { DriverResponse } from '../../../core/models/user.models';
import { TripService } from '../../../core/services/trip.service';
import { TruckService } from '../../../core/services/truck.service';
import { UserService } from '../../../core/services/user.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  imports: [DatePipe, RouterLink, ReactiveFormsModule],
  selector: 'app-trip-details',
  templateUrl: './trip-details.html',
  styleUrl: './trip-details.css',
})
export class TripDetails implements OnInit, OnDestroy {
  private readonly toast = inject(ToastService);
  private readonly tripService = inject(TripService);
  private readonly truckService = inject(TruckService);
  private readonly userService = inject(UserService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  readonly trip = signal<TripDetailsResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly mapError = signal('');

    // Trip replay
  readonly replayPoints = signal<RoutePoint[]>([]);
  readonly replayLoading = signal(false);
  readonly replayError = signal('');
  readonly replayPlaying = signal(false);
  readonly replayTime = signal(0);

  private replayTimer?: ReturnType<typeof setInterval>;
  private replayRequest?: Subscription;
  private replayMarker?: L.Marker;

  readonly replayStart = computed(() => {
    const points = this.replayPoints();
    return points.length ? Date.parse(points[0].recordedAt) : 0;
  });

  readonly replayEnd = computed(() => {
    const points = this.replayPoints();
    return points.length
      ? Date.parse(points[points.length - 1].recordedAt)
      : 0;
  });

  readonly replayPosition = computed(() => {
    const points = this.replayPoints();

    if (!points.length) return null;

    const time = this.replayTime();

    const index = points.findIndex(
      point => Date.parse(point.recordedAt) > time
    );

    if (index === -1) return points[points.length - 1];
    if (index === 0) return points[0];

    const previous = points[index - 1];
    const next = points[index];

    const start = Date.parse(previous.recordedAt);
    const end = Date.parse(next.recordedAt);
    const ratio = (time - start) / (end - start);

    return {
      latitude: previous.latitude +
        (next.latitude - previous.latitude) * ratio,
      longitude: previous.longitude +
        (next.longitude - previous.longitude) * ratio,
      speedKmh: previous.speedKmh,
      recordedAt: new Date(time).toISOString(),
    };
  });

  // trip actions (assign, cancel, complete)
  readonly trucks = signal<TruckResponse[]>([]);
  readonly drivers = signal<DriverResponse[]>([]);
  readonly optionsError = signal('');
  readonly actionBusy = signal(false);

  readonly assignForm = this.fb.group({
    truckId: this.fb.control<number | null>(null, Validators.required),
    driverId: this.fb.control<number | null>(null, Validators.required),
  });

  readonly cancelForm = this.fb.nonNullable.group({
    reason: ['', [Validators.required, Validators.pattern(/\S/)]],
  });

  private tripId = 0;
  private optionsLoaded = false;

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');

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

        this.map = leaflet.map(this.mapEl().nativeElement).setView([31.95, 35.93], 9);

        leaflet
          .tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
          })
          .addTo(this.map);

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

          this.resetReplay();
          this.trip.set(null);
          this.error.set('');
          this.loading.set(true);

          if (!Number.isInteger(id) || id <= 0) {
            this.error.set('Invalid trip ID.');
            this.loading.set(false);
            return of(null);
          }

          this.tripId = id;

          return this.tripService.getDetails(id).pipe(
            catchError((err) => {
              this.error.set(
                err.status === 404 ? 'Trip not found.' : 'Failed to load trip details.',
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

        if (response?.status === 'Completed') {
          this.loadReplay(response.id);
        }

        if (response?.status === 'Planned') {
          this.loadAssignOptions();
        }
      });
  }

  assign(): void {
    if (this.actionBusy()) return;


    if (this.assignForm.invalid) {
      this.assignForm.markAllAsTouched();
      this.toast.error('Select both a truck and a driver.');
      return;
    }

    const { truckId, driverId } = this.assignForm.getRawValue();

    this.actionBusy.set(true);

    this.tripService
      .assign(this.tripId, { truckId: truckId!, driverId: driverId! })
      .pipe(
        finalize(() => this.actionBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.assignForm.reset();
          this.reloadTrip('Truck and driver assigned.');
        },
        error: (err: HttpErrorResponse) =>
          this.toast.error(this.errorMessage(err, 'Could not assign the truck and driver.')),
      });
  }
  dispatch(): void {
    if (this.actionBusy()) return;


    this.actionBusy.set(true);

    this.tripService
      .dispatch(this.tripId)
      .pipe(
        finalize(() => this.actionBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.reloadTrip('Trip dispatched. The driver has been notified.'),
        error: (err: HttpErrorResponse) =>
          this.toast.error(this.errorMessage(err, 'Could not dispatch the trip.')),
      });
  }

  cancelTrip(): void {
    if (this.actionBusy()) return;


    if (this.cancelForm.invalid) {
      this.cancelForm.markAllAsTouched();
      this.toast.error('A reason is required to cancel the trip.');
      return;
    }

    const reason = this.cancelForm.getRawValue().reason.trim();

    this.actionBusy.set(true);

    this.tripService
      .cancel(this.tripId, { reason })
      .pipe(
        finalize(() => this.actionBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.cancelForm.reset();
          this.reloadTrip('Trip cancelled. The driver has been notified.');
        },
        error: (err: HttpErrorResponse) =>
          this.toast.error(this.errorMessage(err, 'Could not cancel the trip.')),
      });
  }

  complete(): void {
    if (this.actionBusy()) return;


    if (!confirm('Mark this trip as Completed? This cannot be undone.')) {
      return;
    }

    this.actionBusy.set(true);

    this.tripService
      .close(this.tripId)
      .pipe(
        finalize(() => this.actionBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.reloadTrip('Trip completed. The truck is available again.'),
        error: (err: HttpErrorResponse) =>
          this.toast.error(this.errorMessage(err, 'Could not complete the trip.')),
      });
  }

  private reloadTrip(successMessage: string): void {
    this.tripService
      .getDetails(this.tripId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (trip) => {
          this.trip.set(trip);
          if (trip.status === 'Completed') {
            this.loadReplay(trip.id);
          }
          this.toast.success(successMessage);
        },
        error: () =>
          this.toast.error(
            'The action succeeded, but the page could not refresh. Please reload the page.',
          ),
      });
  }

  private loadAssignOptions(): void {
    if (this.optionsLoaded) return;

    this.optionsLoaded = true;
    this.loadTrucks();
    this.loadDrivers();
  }

  private loadTrucks(page = 1, collected: TruckResponse[] = []): void {
    this.truckService
      .getAll(page, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          const trucks = [...collected, ...result.items];

          if (page < result.totalPages) {
            this.loadTrucks(page + 1, trucks);
          } else {
            this.trucks.set(trucks.filter((truck) => truck.status === 'Available'));
          }
        },
        error: () => this.optionsError.set('Could not load available trucks.'),
      });
  }

  private loadDrivers(): void {
    this.userService
      .getDrivers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (drivers) => this.drivers.set(drivers.filter((driver) => driver.isActive)),
        error: () => this.optionsError.set('Could not load active drivers.'),
      });
  }

  private errorMessage(err: HttpErrorResponse, fallback: string): string {
    return err.error?.message || err.error?.detail || fallback;
  }

    private loadReplay(id: number): void {
    this.resetReplay();
    this.replayLoading.set(true);

    this.replayRequest = this.tripService
      .getReplay(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.replayLoading.set(false)),
      )
      .subscribe({
        next: (points) => {
          this.replayPoints.set(points);
          this.replayTime.set(this.replayStart());
          this.updateReplayMarker();
        },
        error: () => {
          this.replayError.set('Failed to load trip replay.');
        },
      });
  }

  toggleReplay(): void {
    if (this.replayPlaying()) {
      this.pauseReplay();
      return;
    }

    if (this.replayPoints().length < 2) return;

    const start = this.replayStart();
    const end = this.replayEnd();

    if (end <= start) return;

    if (this.replayTime() >= end) {
      this.replayTime.set(start);
      this.updateReplayMarker();
    }

    this.replayPlaying.set(true);

    const playbackDuration = 20000;
    const speed = (end - start) / playbackDuration;
    let previousTick = Date.now();

    this.replayTimer = setInterval(() => {
      const now = Date.now();
      const elapsed = now - previousTick;
      previousTick = now;

      const nextTime = Math.min(
        this.replayTime() + elapsed * speed,
        end,
      );

      this.replayTime.set(nextTime);
      this.updateReplayMarker();

      if (nextTime >= end) {
        this.pauseReplay();
      }
    }, 100);
  }

  pauseReplay(): void {
    if (this.replayTimer !== undefined) {
      clearInterval(this.replayTimer);
      this.replayTimer = undefined;
    }

    this.replayPlaying.set(false);
  }

  seekReplay(value: number): void {
    this.pauseReplay();

    this.replayTime.set(
      Math.max(
        this.replayStart(),
        Math.min(value, this.replayEnd()),
      ),
    );

    this.updateReplayMarker();
  }

  newDateValue(value: string): number {
  return Date.parse(value);
}

  alertPosition(createdAt: string): number {
    const duration = this.replayEnd() - this.replayStart();

    if (duration <= 0) return 0;

    return Math.max(
      0,
      Math.min(
        100,
        ((Date.parse(createdAt) - this.replayStart()) /
          duration) * 100,
      ),
    );
  }

  private updateReplayMarker(): void {
    const point = this.replayPosition();

    if (!point || !this.map || !this.leaflet) return;

    const position: L.LatLngTuple = [
      point.latitude,
      point.longitude,
    ];

    if (!this.replayMarker) {
      const icon = this.leaflet.divIcon({
        className: 'replay-truck-marker',
        html: '<span style="font-size:28px">🚚</span>',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      this.replayMarker = this.leaflet
        .marker(position, {
          icon,
          zIndexOffset: 1000,
        })
        .addTo(this.map);
    } else {
      this.replayMarker.setLatLng(position);
    }
  }

  private resetReplay(): void {
    this.replayRequest?.unsubscribe();
    this.pauseReplay();

    this.replayMarker?.remove();
    this.replayMarker = undefined;

    this.replayPoints.set([]);
    this.replayTime.set(0);
    this.replayError.set('');
    this.replayLoading.set(false);
  }

  private drawRoute(): void {
    if (!this.map || !this.leaflet || !this.routeLayer) {
      return;
    }

    this.routeLayer.clearLayers();
    this.map.invalidateSize();
    this.updateReplayMarker();

    const trip = this.trip();

    // route travelled .. a line from the saved pings
    const points = [...(trip?.routeTravelled ?? [])].sort(
      (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
    );

    const positions: L.LatLngTuple[] = points.map((point) => [point.latitude, point.longitude]);

    if (positions.length > 1) {
      this.leaflet
        .polyline(positions, {
          color: '#1a56db',
          weight: 4,
        })
        .addTo(this.routeLayer);
    }

    if (positions.length > 0) {
      this.leaflet
        .circleMarker(positions[0], {
          radius: 7,
          color: 'green',
          fillOpacity: 1,
        })
        .bindPopup('Start of recorded route')
        .addTo(this.routeLayer);

      this.leaflet
        .circleMarker(positions[positions.length - 1], {
          radius: 8,
          color: '#1a56db',
          fillOpacity: 1,
        })
        .bindPopup('Last recorded position')
        .addTo(this.routeLayer);
    }

    // the stops as markers section 6.2 numbered in trip order
    const stops = [...(trip?.stops ?? [])].sort((a, b) => a.sequence - b.sequence);
    const stopPositions: L.LatLngTuple[] = [];

    for (const stop of stops) {
      const pos: L.LatLngTuple = [stop.latitude, stop.longitude];
      stopPositions.push(pos);

      const color = stop.zoneType === 'Delivery' ? '#198754' : '#6c757d';
      const arrival = stop.arrivedAt
        ? `Arrived ${new Date(stop.arrivedAt).toLocaleString()}`
        : 'Not arrived';

      this.leaflet
        .circleMarker(pos, {
          radius: 10,
          color,
          fillColor: color,
          fillOpacity: 0.85,
          weight: 2,
        })
        .bindTooltip(String(stop.sequence), { permanent: true, direction: 'top' })
        .bindPopup(`${stop.sequence}. ${stop.zoneName} (${stop.zoneType}) | ${arrival}`)
        .addTo(this.routeLayer);
    }

    // fit the map to the route and the stops together
    const allPositions = [...positions, ...stopPositions];
    // if no bings let the map default to amman instead of error or showing nothing..
    if (allPositions.length === 0) {
      this.map.setView([31.95, 35.93], 9);
      return;
    }

    this.map.fitBounds(this.leaflet.latLngBounds(allPositions), {
      padding: [50, 50],
      maxZoom: 16,
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resetReplay();
    this.map?.remove();
  }
}
