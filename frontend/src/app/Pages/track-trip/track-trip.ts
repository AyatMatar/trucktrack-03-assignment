import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { TrackTripService } from '../../core/services/track-trip.service';

export type TripTrackingStatus = 'Pending' | 'InProgress' | 'Completed' | 'Cancelled' | string;

export interface TripStopTracking {
  order: number;
  name: string;
  estimatedArrival?: string | null;
  actualArrival?: string | null;
}

export interface TruckLastPosition {
  latitude: number;
  longitude: number;
  recordedAt?: string | null;
}

export interface PublicTripTracking {
  status: TripTrackingStatus;
  stops: TripStopTracking[];
  lastPosition: TruckLastPosition | null;
  expectedArrivalTime: string | null;
}

@Component({
  imports: [],
  selector: 'app-track-trip',
  styleUrl: './track-trip.css',
  templateUrl: './track-trip.html',
})
export class TrackTrip implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly trackingService = inject(TrackTripService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly tracking = signal<PublicTripTracking | null>(null);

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
          if (err.status === 404 || err.status === 410) {
            this.errorMessage.set('This tracking link has expired or is not valid.');
          } else {
            this.errorMessage.set('Unable to load tracking information right now.');
          }
        },
      });
  }
}