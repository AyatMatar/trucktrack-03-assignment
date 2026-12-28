import { Component, DOCUMENT, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProfileService } from '../../core/services/profile.service';
import { NotificationResponse } from '../../core/models/notification.models';
import { ToastService } from '../../core/services/toast.service';

// shared navbar for the driver pages: links, notifications bell and the driver menu
@Component({
  selector: 'app-driver-layout',
  imports: [DatePipe, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './driver-layout.html',
  styleUrl: './driver-layout.css',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeMenu()',
  },
})
export class DriverLayout implements OnInit, OnDestroy {
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly addedLinks: HTMLLinkElement[] = [];

  readonly notifications = signal<NotificationResponse[]>([]);
  readonly notificationsLoading = signal(true);
  readonly notificationsError = signal<string | null>(null);
  readonly markingId = signal<number | null>(null);

  readonly unreadCount = computed(
    () => this.notifications().filter((notification) => !notification.isRead).length,
  );

  readonly openMenu = signal<'bell' | 'user' | null>(null);
  readonly driverName = signal('');
  readonly photoUrl = signal<string | null>(null);
  readonly initials = computed(
    () =>
      this.driverName()
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('') || 'D',
  );

  ngOnInit(): void {
    this.loadStyles();
    // the driver pages do not load the bootstrap reset, so remove the default page margin
    this.document.body.style.margin = '0';
    // keep room for the scrollbar so the navbar does not shift between short and long pages
    this.document.documentElement.style.setProperty('scrollbar-gutter', 'stable');
    if (!this.auth.getToken()) return;
    this.loadNotifications();
    this.loadDriver();
  }

  ngOnDestroy(): void {
    this.document.body.style.removeProperty('margin');
    this.document.documentElement.style.removeProperty('scrollbar-gutter');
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

  private loadDriver(): void {
    this.profileService.getMyProfile().subscribe({
      next: (profile) => {
        this.driverName.set(profile.fullName);
        this.photoUrl.set(this.profileService.photoSrc(profile.photoUrl));
      },
      error: () => this.driverName.set(''),
    });
  }

  toggleMenu(menu: 'bell' | 'user'): void {
    this.openMenu.update((open) => (open === menu ? null : menu));
  }

  closeMenu(): void {
    this.openMenu.set(null);
  }

  // close the open menu when clicking anywhere outside it
  onDocumentClick(event: MouseEvent): void {
    if (!(event.target as Element | null)?.closest('.menu-wrap')) {
      this.closeMenu();
    }
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
    this.router.navigate(['/login']);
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
          list.map((item) => (item.id === notification.id ? { ...item, isRead: true } : item)),
        );
        this.markingId.set(null);
      },
      error: (e: HttpErrorResponse) => {
        this.markingId.set(null);
        if (e.status === 401) this.router.navigate(['/login']);
        else {
          this.toast.error(e.error?.detail ?? e.error?.title ?? 'Could not mark the notification as read.');
        }
      },
    });
  }
}
