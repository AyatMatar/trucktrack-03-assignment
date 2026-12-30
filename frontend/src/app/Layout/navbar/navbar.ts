import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Subscription, interval } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { NotificationResponse } from '../../core/models/notification.models';
import { ToastService } from '../../core/services/toast.service';
import { ProfileService } from '../../core/services/profile.service';

@Component({
  selector: 'app-navbar',
  imports: [DatePipe, RouterLink],
  host: {
    '(document:click)': 'closeOutside($event)',
    '(keydown.escape)': "openMenu.set('')",
  },
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly element = inject(ElementRef);
  private readonly profileService = inject(ProfileService);
  private countRequest?: Subscription;

  readonly openMenu = signal('');
  readonly unreadCount = signal(0);
  readonly notifications = signal<NotificationResponse[]>([]);
  readonly notificationsLoading = signal(false);
  readonly notificationsError = signal<string | null>(null);
  readonly markingId = signal<number | null>(null);
  readonly unreadOnly = signal(false);

  // the signed-in user shown in the top bar
  readonly userName = signal('');
  readonly role = signal('');
  readonly photoUrl = signal<string | null>(null);
  readonly initials = computed(
    () =>
      this.userName()
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('') || 'U',
  );

  constructor() {
    afterNextRender(() => {
      this.loadUnreadCount();
      this.loadUser();
      interval(30000)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.loadUnreadCount());
    });
  }

  private loadUser(): void {
    this.role.set(this.auth.getRole() ?? '');
    this.profileService
      .getMyProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.userName.set(profile.fullName);
          this.photoUrl.set(this.profileService.photoSrc(profile.photoUrl));
        },
        error: () => this.userName.set(''),
      });
  }

  toggle(menu: string): void {
    this.openMenu.update((open) => (open === menu ? '' : menu));
    if (this.openMenu() === 'notifications') {
      this.loadUnreadCount();
      this.loadNotifications();
    }
  }

  closeOutside(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target)) this.openMenu.set('');
  }

  private loadUnreadCount(): void {
    this.countRequest?.unsubscribe();
    this.countRequest = this.notificationService.getUnreadCount()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (count) => this.unreadCount.set(count),
        // Keep the last count until the next refresh.
        error: () => {},
      });
  }

  loadNotifications(unreadOnly = this.unreadOnly()): void {
    if (this.notificationsLoading() || this.markingId() !== null) return;

    this.unreadOnly.set(unreadOnly);
    this.notificationsLoading.set(true);
    this.notificationsError.set(null);
    this.notificationService.getMine(unreadOnly)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (notifications) => {
          this.notifications.set(notifications);
          this.notificationsLoading.set(false);
        },
        error: () => {
          this.notifications.set([]);
          this.notificationsLoading.set(false);
          this.notificationsError.set('Could not load your notifications.');
        },
      });
  }

  markAsRead(notification: NotificationResponse): void {
    if (notification.isRead || this.markingId() !== null) return;

    this.markingId.set(notification.id);
    this.notificationsError.set(null);
    this.notificationService.markAsRead(notification.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.markingId.set(null);
          this.unreadCount.update((count) => Math.max(0, count - 1));
          this.loadUnreadCount();
          if (this.unreadOnly()) {
            this.loadNotifications();
            return;
          }
          this.notifications.update((list) =>
            list.map((item) =>
              item.id === notification.id ? { ...item, isRead: true } : item,
            ),
          );
        },
        error: () => {
          this.markingId.set(null);
          this.toast.error('Could not mark the notification as read.');
        },
      });
  }

  toggleSidebar(): void {
    // support proper responsiveness on mobile view
    const isMobile = window.innerWidth < 992;
    document.getElementById('sidebar')?.classList.toggle(isMobile ? 'show' : 'collapsed');
  }
  logout(): void {
    this.auth.logout();
    this.openMenu.set('');
    this.router.navigate(['/login']);
  }
}
