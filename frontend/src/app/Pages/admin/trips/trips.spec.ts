import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Trips } from './trips';
import { TripService } from '../../../core/services/trip.service';
import { CustomerService } from '../../../core/services/customer.service';
import { TruckService } from '../../../core/services/truck.service';
import { UserService } from '../../../core/services/user.service';
import { ToastService } from '../../../core/services/toast.service';

describe('Trips', () => {
  let component: Trips;
  let fixture: ComponentFixture<Trips>;

  const tripService = {
    getAll: vi.fn().mockReturnValue(of({
      items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0,
    })),
    dispatch: vi.fn(),
  };
  const customerService = {
    getAll: vi.fn().mockReturnValue(of({
      items: [], page: 1, pageSize: 50, totalCount: 0, totalPages: 0,
    })),
  };
  const truckService = {
    getAll: vi.fn().mockReturnValue(of({
      items: [], page: 1, pageSize: 50, totalCount: 0, totalPages: 0,
    })),
  };
  const userService = {
    getDrivers: vi.fn().mockReturnValue(of([])),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [Trips],
      providers: [
        provideRouter([]),
        { provide: TripService, useValue: tripService },
        { provide: CustomerService, useValue: customerService },
        { provide: TruckService, useValue: truckService },
        { provide: UserService, useValue: userService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Trips);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should dispatch a planned assigned trip and update its status', () => {
    const trip = {
      id: 1,
      reference: 'TRIP-001',
      customerId: 1,
      customerName: 'Customer',
      driverId: 2,
      driverName: 'Driver',
      truckId: 3,
      truckPlateNumber: 'ABC-123',
      plannedStart: '2026-12-20T10:00:00Z',
      expectedArrival: '2026-12-20T12:00:00Z',
      status: 'Planned' as const,
    };
    component.trips.set([trip]);
    tripService.dispatch.mockReturnValue(of({
      ...trip,
      status: 'Dispatched',
    }));

    component.dispatch(trip);

    expect(tripService.dispatch).toHaveBeenCalledWith(1);
    expect(component.trips()[0].status).toBe('Dispatched');
    expect(TestBed.inject(ToastService).toasts().at(-1)?.message).toContain('The driver has been notified');
  });

  it('should not dispatch a trip without a truck and driver', () => {
    const trip = {
      id: 1,
      reference: 'TRIP-001',
      customerId: 1,
      customerName: 'Customer',
      driverId: null,
      driverName: null,
      truckId: null,
      truckPlateNumber: null,
      plannedStart: '2026-12-20T10:00:00Z',
      expectedArrival: '2026-12-20T12:00:00Z',
      status: 'Planned' as const,
    };

    component.dispatch(trip);

    expect(tripService.dispatch).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts().at(-1)?.message).toBe(
      'A truck and a driver must be assigned before dispatching.',
    );
  });
});
