import {
  Component,
  DOCUMENT,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { MyTrip, MyTripsService } from '../../core/services/my-trip.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationResponse } from '../../core/models/notification.models';
import { DriverDashboardCards } from './driver-dashboard/driver-dashboard';

@Component({
  imports: [DatePipe, RouterLink, DriverDashboardCards],
  selector: 'app-my-trips',
  templateUrl: './my-trip.html',
  styleUrl: './my-trip.css',
})
export class MyTrips implements OnInit, OnDestroy {
  private readonly service = inject(MyTripsService);
  private readonly notificationService = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly addedLinks: HTMLLinkElement[] = [];

  readonly trips = signal<MyTrip[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly startingId = signal<number | null>(null);

  readonly notifications = signal<NotificationResponse[]>([]);
  readonly notificationsLoading = signal(true);
  readonly notificationsError = signal<string | null>(null);
  readonly markingId = signal<number | null>(null);
  readonly notificationsOpen = signal(true);

  readonly unreadCount = computed(
    () => this.notifications().filter((notification) => !notification.isRead).length,
  );

  ngOnInit(): void {
    this.loadStyles();

    if (!this.auth.getToken()) {
      this.router.navigate(['/login']);
      return;
    }
    this.load();
    this.loadNotifications();
  }

  ngOnDestroy(): void {
    this.addedLinks.forEach((link) => link.remove());
  }

  // icons + the Inter font used by the driver portal design
  private loadStyles(): void {
    for (const href of [
      'site/vendor/bootstrap-icons/bootstrap-icons.css',
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
    ]) {
      if (this.document.head.querySelector(`link[rel="stylesheet"][href="${href}"]`)) continue;
      const link = this.document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      this.document.head.appendChild(link);
      this.addedLinks.push(link);
    }
  }

  toggleNotifications(): void {
    this.notificationsOpen.update((value) => !value);
  }

  loadNotifications(): void {
    this.notificationsLoading.set(true);
    this.notificationsError.set(null);
    this.notificationService.getMine().subscribe({
      next: (notifications) => {
        this.notifications.set(notifications);
        this.notificationsLoading.set(false);
      },
      error: (e) => {
        this.notificationsLoading.set(false);
        if (e.status === 401) this.router.navigate(['/login']);
        else this.notificationsError.set('Could not load your notifications.');
      },
    });
  }

  markAsRead(notification: NotificationResponse): void {
    if (notification.isRead || this.markingId() !== null) return;

    this.markingId.set(notification.id);
    this.notificationsError.set(null);

    this.notificationService.markAsRead(notification.id).subscribe({
      next: () => {
        this.notifications.update((list) =>
          list.map((item) =>
            item.id === notification.id ? { ...item, isRead: true } : item,
          ),
        );
        this.markingId.set(null);
      },
      error: (e: HttpErrorResponse) => {
        this.markingId.set(null);
        if (e.status === 401) this.router.navigate(['/login']);
        else {
          this.notificationsError.set(
            e.error?.detail ?? e.error?.title ?? 'Could not mark the notification as read.',
          );
        }
      },
    });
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