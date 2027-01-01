import { Component, DOCUMENT, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { MyTrip, MyTripsService } from '../../core/services/my-trip.service';
import { AuthService } from '../../core/services/auth.service';
import { ProfileService } from '../../core/services/profile.service';
import { TRIP_STATUS_VIEW } from './trip-status';
import { ToastService } from '../../core/services/toast.service';

type TripFilter = 'all' | 'upcoming' | 'delivered' | 'completed';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-my-trips',
  templateUrl: './my-trip.html',
  styleUrl: './my-trip.css',
})
export class MyTrips implements OnInit, OnDestroy {
  private readonly toast = inject(ToastService);
  private readonly service = inject(MyTripsService);
  private readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly addedLinks: HTMLLinkElement[] = [];

  readonly userName = signal('');
  readonly trips = signal<MyTrip[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly startingId = signal<number | null>(null);

  readonly filters: { value: TripFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'upcoming', label: 'Coming up' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'completed', label: 'Completed' },
  ];
  readonly filter = signal<TripFilter>('all');

  readonly filteredTrips = computed(() => {
    const filter = this.filter();
    if (filter === 'all') return this.trips();
    return this.trips().filter((trip) => TRIP_STATUS_VIEW[trip.status].tone === filter);
  });

  // 6 cards per page
  readonly pageSize = 6;
  readonly page = signal(1);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredTrips().length / this.pageSize)));
  readonly pages = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));
  readonly visibleTrips = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredTrips().slice(start, start + this.pageSize);
  });
  readonly rangeLabel = computed(() => {
    const total = this.filteredTrips().length;
    const start = (this.page() - 1) * this.pageSize + 1;
    return `${start}–${Math.min(start + this.pageSize - 1, total)} of ${total}`;
  });

  setFilter(filter: TripFilter): void {
    this.filter.set(filter);
    this.page.set(1);
  }

  goTo(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.document.defaultView?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnInit(): void {
    this.loadStyles();

    if (!this.auth.getToken()) {
      this.router.navigate(['/login']);
      return;
    }
    this.loadUserName();
    this.load();
  }

  // the name of the signed in user, shown at the top of the page
  private loadUserName(): void {
    this.profileService.getMyProfile().subscribe({
      next: (profile) => this.userName.set(profile.fullName),
      error: () => this.userName.set(''), // the trips still work without the name
    });
  }

  // remove the token, then go to login
  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  ngOnDestroy(): void {
    this.addedLinks.forEach((link) => link.remove());
  }

  // icons + the Inter and Poppins fonts used by the driver pages
  private loadStyles(): void {
    for (const href of [
      'site/vendor/bootstrap-icons/bootstrap-icons.css',
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap',
    ]) {
      if (this.document.head.querySelector(`link[rel="stylesheet"][href="${href}"]`)) continue;
      const link = this.document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      this.document.head.appendChild(link);
      this.addedLinks.push(link);
    }
  }

  load(): void {
    this.loading.set(true);
    // the API returns at most 50 trips per call, so read every page and page the cards here
    this.service
      .getMyTrips(1, 50)
      .pipe(
        switchMap((first) =>
          first.totalPages <= 1
            ? of([first])
            : forkJoin([
                of(first),
                ...Array.from({ length: first.totalPages - 1 }, (_, i) => this.service.getMyTrips(i + 2, 50)),
              ]),
        ),
        map((pages) => pages.flatMap((p) => p.items)),
      )
      .subscribe({
        next: (items) => {
          this.trips.set(items);
          this.page.set(1);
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
    this.service.start(trip.id).subscribe({
      next: () => {
        this.trips.update((list) =>
          list.map((t) => (t.id === trip.id ? { ...t, status: 'InTransit' as const } : t)),
        );
        this.startingId.set(null);
        this.toast.success(`Trip ${trip.reference} started.`);
      },
      error: (e) => {
        this.startingId.set(null);
        this.toast.error(e.error?.detail ?? e.error?.title ?? 'Could not start the trip.');
      },
    });
  }

  view(trip: MyTrip) {
    return TRIP_STATUS_VIEW[trip.status];
  }

  // "Today, Dec 27", "Tomorrow, Dec 28" or just "Dec 17"
  dayLabel(value: string): string {
    const date = new Date(value);
    const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    if (date.toDateString() === today.toDateString()) return `Today, ${day}`;
    if (date.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${day}`;
    return date.getFullYear() === today.getFullYear()
      ? day
      : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
