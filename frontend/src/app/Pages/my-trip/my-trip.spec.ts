import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MyTrips } from './my-trip';
import { MyTripsService } from '../../core/services/my-trip.service';
import { NotificationService } from '../../core/services/notification.service';
import { AuthService } from '../../core/services/auth.service';
import { ProfileService } from '../../core/services/profile.service';

describe('MyTrips', () => {
  let component: MyTrips;
  let fixture: ComponentFixture<MyTrips>;

  const myTripsService = {
    getMyTrips: vi.fn().mockReturnValue(of({
      items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0,
    })),
    start: vi.fn(),
  };
  const notificationService = {
    getMine: vi.fn().mockReturnValue(of([])),
    getUnreadCount: vi.fn().mockReturnValue(of(0)),
    markAsRead: vi.fn().mockReturnValue(of(undefined)),
  };
  const authService = {
    getToken: vi.fn().mockReturnValue('token'),
    logout: vi.fn(),
  };
  const profileService = {
    getMyProfile: vi.fn().mockReturnValue(of({ fullName: 'Omar Nasser', photoUrl: null })),
    photoSrc: vi.fn().mockReturnValue(null),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    myTripsService.getMyTrips.mockReturnValue(of({
      items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0,
    }));
    notificationService.getMine.mockReturnValue(of([]));
    notificationService.markAsRead.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [MyTrips],
      providers: [
        provideRouter([]),
        { provide: MyTripsService, useValue: myTripsService },
        { provide: NotificationService, useValue: notificationService },
        { provide: AuthService, useValue: authService },
        { provide: ProfileService, useValue: profileService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyTrips);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load the driver notifications', () => {
    notificationService.getMine.mockReturnValue(of([
      {
        id: 1,
        title: 'Trip dispatched',
        message: 'Trip TRIP-001 has been dispatched.',
        link: '/trips/10',
        isRead: false,
        createdAt: '2026-12-20T10:00:00Z',
      },
    ]));

    component.loadNotifications();

    expect(component.notifications().length).toBe(1);
    expect(component.unreadCount()).toBe(1);
  });

  it('should mark a notification as read', () => {
    const notification = {
      id: 1,
      title: 'Trip dispatched',
      message: 'Trip TRIP-001 has been dispatched.',
      link: '/trips/10',
      isRead: false,
      createdAt: '2026-12-20T10:00:00Z',
    };
    component.notifications.set([notification]);

    component.markAsRead(notification);

    expect(notificationService.markAsRead).toHaveBeenCalledWith(1);
    expect(component.notifications()[0].isRead).toBe(true);
    expect(component.unreadCount()).toBe(0);
  });

  it('should show the driver name and initials', () => {
    expect(component.driverName()).toBe('Omar Nasser');
    expect(component.initials()).toBe('ON');
  });

  it('should open one menu at a time', () => {
    component.toggleMenu('bell');
    expect(component.openMenu()).toBe('bell');

    component.toggleMenu('user');
    expect(component.openMenu()).toBe('user');

    component.closeMenu();
    expect(component.openMenu()).toBeNull();
  });

  it('should log out and go to the login page', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.logout();

    expect(authService.logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
