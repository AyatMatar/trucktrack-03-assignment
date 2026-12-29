import { Component, OnDestroy, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { MyTripsService } from '../../core/services/my-trip.service';
import { TripResponse, TripStopResponse } from '../../core/models/trip.models';
import { environment } from '../../../environments/environment';
import { MyTripStatus } from '../../core/services/my-trip.service';
import { TRIP_STATUS_VIEW } from '../my-trip/trip-status';
import { ToastService } from '../../core/services/toast.service';

interface PodDraft {
  receiverName: string;
  file: File | null;
  preview: string | null;
  error: string | null;
}

// live location.. what the driver sees under the trip summary
type LocationState = 'off' | 'waiting' | 'sharing' | 'denied' | 'unsupported' | 'error';

const PING_INTERVAL_MS = 10_000; // every 10s

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-my-trip-details',
  templateUrl: './my-trip-details.html',
  styleUrl: './my-trip-details.css',
})
export class MyTripDetailsPage implements OnInit, OnDestroy {
  private readonly toast = inject(ToastService);
  private readonly service = inject(MyTripsService);
  private readonly route = inject(ActivatedRoute);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly trip = signal<TripResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly savingZoneId = signal<number | null>(null);
  readonly drafts = signal<Record<number, PodDraft>>({});

  // live location extra feature
  readonly locationState = signal<LocationState>('off');
  readonly lastSentAt = signal<Date | null>(null);
  private watchId: number | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private lastPosition: GeolocationPosition | null = null; // hold the browser readings
  private sendingPing = false; //stops two pings from overlapping if the network is slow

  private readonly tripId = Number(this.route.snapshot.paramMap.get('id'));

  ngOnInit(): void {
    if (this.isBrowser) this.load();
  }

  ngOnDestroy(): void {
    Object.values(this.drafts()).forEach((d) => d.preview && URL.revokeObjectURL(d.preview));
    this.stopTracking();
  }

  load(): void {
    this.loading.set(true);
    this.service.getTrip(this.tripId).subscribe({
      next: (trip) => {
        this.setTrip(trip);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(e.error?.detail ?? 'Could not load this trip.');
      },
    });
  }

  // this here sorts the stops and starts or stops live location to match the trip status
  private setTrip(trip: TripResponse): void {
    this.trip.set({ ...trip, stops: [...trip.stops].sort((a, b) => a.sequence - b.sequence) });
    if (trip.status === 'InTransit') this.startTracking();
    else this.stopTracking();
  }

  // live location feature Implementation-

  private startTracking(): void {
    if (!this.isBrowser || this.watchId !== null) return;

    if (!('geolocation' in navigator)) {
      this.locationState.set('unsupported');
      return;
    }

    this.locationState.set('waiting');

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const isFirst = this.lastPosition === null;
        this.lastPosition = position;
        // send the first fix right away so the truck shows on the map - no need to wait 10s here
        if (isFirst) this.sendLatestPosition();
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          this.stopTracking();
          this.locationState.set('denied');
        } else {
          // no signal or a timeout I let it keep watching as it may come back
          this.locationState.set('error');
        }
      },
      // highaccuracy to use most accurate source for the bing like the phone GPS
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }, // timeout after 15s if browser couldn't get the location
    );

    this.pingTimer = setInterval(() => this.sendLatestPosition(), PING_INTERVAL_MS);
  }

  private stopTracking(): void {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    if (this.pingTimer !== null) clearInterval(this.pingTimer);
    this.watchId = null;
    this.pingTimer = null;
    this.lastPosition = null;
    this.locationState.set('off');
  }

  private sendLatestPosition(): void {
    const position = this.lastPosition;
    if (!position || this.sendingPing) return;

    // the browser gives metres per second or null when it does not know
    // 1 m/s = 3.6 km/h. To go from m/s to km/h I need to multiply by 3600 ÷ 1000 = 3.6
    const speed = position.coords.speed;
    const speedKmh = speed === null ? 0 : Math.round(speed * 3.6);

    this.sendingPing = true;
    this.service
      .sendPing(this.tripId, {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        speedKmh,
      })
      .pipe(finalize(() => (this.sendingPing = false)))
      .subscribe({
        next: () => {
          this.locationState.set('sharing');
          this.lastSentAt.set(new Date());
        },
        error: (e: HttpErrorResponse) => {
          // 400/409-- the trip is no longer In Transit, so reload it (this also stops tracking)
          if (e.status === 400 || e.status === 409) this.load();
          else this.locationState.set('error');
        },
      });
  }

  // --- trip stops and proof of delivery --

  readonly brokenPhotos = signal<Set<number>>(new Set());

  readonly selectedZoneId = signal<number | null>(null);

  activeStop(trip: TripResponse): TripStopResponse | null {
    const deliveries = this.deliveryStops(trip);
    return (
      deliveries.find((s) => s.zoneId === this.selectedZoneId()) ??
      deliveries.find((s) => !this.hasPod(s)) ??
      deliveries[deliveries.length - 1] ??
      null
    );
  }

  select(stop: TripStopResponse): void {
    if (stop.zoneType === 'Delivery') this.selectedZoneId.set(stop.zoneId);
  }

  deliveryStops(trip: TripResponse): TripStopResponse[] {
    return trip.stops.filter((s) => s.zoneType === 'Delivery');
  }

  deliveredCount(trip: TripResponse): number {
    return this.deliveryStops(trip).filter((s) => this.hasPod(s)).length;
  }

  progress(trip: TripResponse): number {
    const total = this.deliveryStops(trip).length;
    return total ? Math.round((this.deliveredCount(trip) / total) * 100) : 0;
  }

  allDelivered(trip: TripResponse): boolean {
    const deliveries = this.deliveryStops(trip);
    return deliveries.length > 0 && deliveries.every((s) => this.hasPod(s));
  }

  photoFailed(zoneId: number): void {
    this.brokenPhotos.update((set) => new Set(set).add(zoneId));
  }

  // same label and colour as the trip cards
  statusView(status: string) {
    return (
      TRIP_STATUS_VIEW[status as MyTripStatus] ?? { label: status, icon: '', tone: 'upcoming' }
    );
  }

  hasPod(stop: TripStopResponse): boolean {
    return !!stop.receiverName && !!stop.podPhotoUrl;
  }

  draft(zoneId: number): PodDraft {
    return this.drafts()[zoneId] ?? { receiverName: '', file: null, preview: null, error: null };
  }

  photoSrc(url: string | null): string | null {
    return url ? environment.apiUrl.replace(/\/api$/, '') + url : null;
  }

  setName(zoneId: number, value: string): void {
    this.updateDraft(zoneId, { receiverName: value, error: null });
  }

  setPhoto(zoneId: number, input: HTMLInputElement): void {
    const file = input.files?.[0] ?? null;
    const old = this.draft(zoneId).preview;
    if (old) URL.revokeObjectURL(old);
    this.updateDraft(zoneId, {
      file,
      preview: file ? URL.createObjectURL(file) : null,
      error: null,
    });
    input.value = ''; // the same input is reused for the next stop, so let it fire again
  }

  confirm(stop: TripStopResponse): void {
    const draft = this.draft(stop.zoneId);
    const receiverName = draft.receiverName.trim();

    if (!receiverName || !draft.file) {
      this.updateDraft(stop.zoneId, {
        error: !receiverName ? 'Receiver name is required.' : 'A photo is required.',
      });
      return;
    }

    this.savingZoneId.set(stop.zoneId);
    this.service
      .uploadPodPhoto(draft.file)
      .pipe(
        switchMap((res) =>
          this.service.recordPod(this.tripId, stop.zoneId, {
            receiverName,
            podPhotoUrl: res.podPhotoUrl,
          }),
        ),
        finalize(() => this.savingZoneId.set(null)),
      )
      .subscribe({
        next: (trip) => {
          // setTrip here also stops live location once the trip is Delivered
          this.setTrip(trip);
          if (draft.preview) URL.revokeObjectURL(draft.preview);
          this.drafts.update(({ [stop.zoneId]: _, ...rest }) => rest);
          this.selectedZoneId.set(null);
          this.toast.success(
            trip.status === 'Delivered'
              ? 'All deliveries recorded. The trip is delivered.'
              : `Delivery to ${stop.zoneName} recorded.`,
          );
        },
        error: (e) => {
          this.toast.error(e.error?.detail ?? e.error?.title ?? 'Could not record the delivery.');
        },
      });
  }

  private updateDraft(zoneId: number, changes: Partial<PodDraft>): void {
    this.drafts.update((all) => ({ ...all, [zoneId]: { ...this.draft(zoneId), ...changes } }));
  }
}
