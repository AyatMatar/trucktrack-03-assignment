import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MyTrips } from './my-trip';
import { MyTripsService } from '../../core/services/my-trip.service';
import { AuthService } from '../../core/services/auth.service';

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

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyTrips],
      providers: [
        provideRouter([]),
        { provide: MyTripsService, useValue: myTripsService },
        { provide: AuthService, useValue: authService },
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
});
