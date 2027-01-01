import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { MyTrips } from './my-trip';
import { MyTripsService } from '../../core/services/my-trip.service';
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
  const authService = {
    getToken: vi.fn().mockReturnValue('token'),
    logout: vi.fn(),
  };

  const profileService = {
    getMyProfile: vi.fn().mockReturnValue(of({ fullName: 'Test Driver' })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyTrips],
      providers: [
        provideRouter([]),
        { provide: MyTripsService, useValue: myTripsService },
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

  it('should load the driver trips', () => {
    expect(myTripsService.getMyTrips).toHaveBeenCalled();
    expect(component.loading()).toBe(false);
  });

  it('should show the user name', () => {
    expect(fixture.nativeElement.querySelector('.welcome').textContent).toContain('Test Driver');
  });

  it('should remove the token and go to login on logout', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.nativeElement.querySelector('.logout-btn').click();

    expect(authService.logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});
