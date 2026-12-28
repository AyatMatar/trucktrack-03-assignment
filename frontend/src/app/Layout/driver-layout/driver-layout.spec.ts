import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DriverLayout } from './driver-layout';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProfileService } from '../../core/services/profile.service';

describe('DriverLayout', () => {
  let component: DriverLayout;
  let fixture: ComponentFixture<DriverLayout>;

  const notifications = [
    { id: 1, title: 'Trip dispatched', message: 'Trip TRK-001 is ready.', link: '/trips/1', isRead: false, createdAt: '2026-12-20T10:00:00Z' },
    { id: 2, title: 'Trip dispatched', message: 'Trip TRK-002 is ready.', link: '/trips/2', isRead: true, createdAt: '2026-12-19T10:00:00Z' },
  ];

  const notificationService = {
    getMine: vi.fn().mockReturnValue(of(notifications)),
    markAsRead: vi.fn().mockReturnValue(of(undefined)),
  };
  const profileService = {
    getMyProfile: vi.fn().mockReturnValue(of({ fullName: 'Omar Nasser', photoUrl: null })),
    photoSrc: vi.fn().mockReturnValue(null),
  };
  const authService = {
    getToken: vi.fn().mockReturnValue('token'),
    logout: vi.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DriverLayout],
      providers: [
        provideRouter([]),
        { provide: NotificationService, useValue: notificationService },
        { provide: ProfileService, useValue: profileService },
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DriverLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load the notifications and count the unread ones', () => {
    expect(notificationService.getMine).toHaveBeenCalled();
    expect(component.notifications().length).toBe(2);
    expect(component.unreadCount()).toBe(1);
  });

  it('should mark a notification as read', () => {
    component.markAsRead(component.notifications()[0]);
    expect(notificationService.markAsRead).toHaveBeenCalledWith(1);
    expect(component.unreadCount()).toBe(0);
  });

  it('should show the driver name and initials', () => {
    expect(component.driverName()).toBe('Omar Nasser');
    expect(component.initials()).toBe('ON');
  });

  it('should keep only one menu open at a time', () => {
    component.toggleMenu('bell');
    expect(component.openMenu()).toBe('bell');
    component.toggleMenu('user');
    expect(component.openMenu()).toBe('user');
    component.toggleMenu('user');
    expect(component.openMenu()).toBeNull();
  });

  it('should log out and go to the login page', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.logout();
    expect(authService.logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
