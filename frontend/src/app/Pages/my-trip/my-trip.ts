import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MyTrip, MyTripsService } from '../../core/services/my-trip.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-my-trips',
  templateUrl: './my-trip.html',
  styleUrl: './my-trip.css',
})
export class MyTrips implements OnInit {
  private readonly service = inject(MyTripsService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly trips = signal<MyTrip[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly startingId = signal<number | null>(null);

  ngOnInit(): void {
    if (!this.auth.getToken()) {
      this.router.navigate(['/login']);
      return;
    }
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.getMyTrips().subscribe({
      next: (r) => {
        this.trips.set(r.items);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        if (e.status === 401) this.router.navigate(['/login']);
        else this.error.set('Could not load your trips.');
      },
    });
  }

  start(trip: MyTrip): void {
    this.startingId.set(trip.id);
    this.error.set(null);
    this.service.start(trip.id).subscribe({
      next: () => {
        this.trips.update((list) =>
          list.map((t) => (t.id === trip.id ? { ...t, status: 'InTransit' as const } : t)),
        );
        this.startingId.set(null);
      },
      error: (e) => {
        this.startingId.set(null);
        this.error.set(e.error?.detail ?? e.error?.title ?? 'Could not start the trip.');
      },
    });
  }
}