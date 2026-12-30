import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { Navbar } from './navbar';
import { ToastService } from '../../core/services/toast.service';
import { ProfileService } from '../../core/services/profile.service';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;
  const notification = {
    id: 1,
    title: 'Trip updated',
    message: 'The trip has started.',
    link: null,
    isRead: false,
    createdAt: '2026-12-01T10:00:00Z',
  };
  const notificationService = {
    getMine: vi.fn(),
    getUnreadCount: vi.fn(),
    markAsRead: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    notificationService.getMine.mockReturnValue(of([notification]));
    notificationService.getUnreadCount.mockReturnValue(of(25));
    notificationService.markAsRead.mockReturnValue(of(undefined));
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { getRole: () => 'Admin' } },
        {
          provide: ProfileService,
          useValue: { getMyProfile: () => of({ fullName: 'Admin User', photoUrl: null }), photoSrc: () => null },
        },
        { provide: NotificationService, useValue: notificationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the total unread count before opening the list', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.badge').textContent).toContain('25');
    expect(notificationService.getMine).not.toHaveBeenCalled();
  });

  it('marks an item as read and hides the badge when none remain', () => {
    component.toggle('notifications');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.unread').textContent).toContain(notification.title);

    notificationService.getUnreadCount.mockReturnValue(of(0));
    fixture.nativeElement.querySelector('.unread button').click();
    fixture.detectChanges();
    expect(notificationService.markAsRead).toHaveBeenCalledWith(1);
    expect(component.notifications()[0].isRead).toBe(true);
    expect(fixture.nativeElement.querySelector('.badge')).toBeNull();
  });

  it('keeps the item unread if marking fails', () => {
    component.toggle('notifications');
    notificationService.markAsRead.mockReturnValue(throwError(() => new Error()));
    component.markAsRead(notification);
    expect(component.notifications()[0].isRead).toBe(false);
    expect(component.unreadCount()).toBe(25);
    expect(component.markingId()).toBeNull();
    expect(TestBed.inject(ToastService).toasts().at(-1)?.type).toBe('error');
  });

  it('reloads the unread list after marking an item', () => {
    component.loadNotifications(true);
    notificationService.getMine.mockReturnValue(of([]));
    component.markAsRead(notification);
    expect(notificationService.getMine).toHaveBeenLastCalledWith(true);
    expect(component.notifications()).toEqual([]);
  });

  it('allows a failed list request to be retried', () => {
    notificationService.getMine.mockReturnValueOnce(throwError(() => new Error()));
    component.toggle('notifications');
    expect(component.notificationsError()).toBeTruthy();
    component.loadNotifications();
    expect(component.notificationsError()).toBeNull();
    expect(component.notifications()).toEqual([notification]);
  });
});
