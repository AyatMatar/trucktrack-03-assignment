import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CreateTrip } from './create-trip';
import { CustomerService } from '../../../core/services/customer.service';
import { ZoneService } from '../../../core/services/zone.service';
import { TripService } from '../../../core/services/trip.service';
import { TruckService } from '../../../core/services/truck.service';
import { UserService } from '../../../core/services/user.service';
import { ToastService } from '../../../core/services/toast.service';

describe('CreateTrip', () => {
  let component: CreateTrip;
  let fixture: ComponentFixture<CreateTrip>;
  const customerService = {
    getAll: vi.fn().mockReturnValue(of({
      items: [], page: 1, pageSize: 50, totalCount: 0, totalPages: 0,
    })),
  };
  const zoneService = {
    getAll: vi.fn().mockReturnValue(of({
      items: [], page: 1, pageSize: 50, totalCount: 0, totalPages: 0,
    })),
  };
  const tripService = {
    create: vi.fn(),
    assign: vi.fn(),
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
      imports: [CreateTrip],
      providers: [
        provideRouter([]),
        { provide: CustomerService, useValue: customerService },
        { provide: ZoneService, useValue: zoneService },
        { provide: TripService, useValue: tripService },
        { provide: TruckService, useValue: truckService },
        { provide: UserService, useValue: userService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateTrip);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load active drivers', () => {
    userService.getDrivers.mockReturnValue(of([
      { id: 4, fullName: 'Omar Nasser', isActive: true },
      { id: 5, fullName: 'Ahmad Khalil', isActive: false },
    ]));

    component['loadDrivers']();

    expect(userService.getDrivers).toHaveBeenCalled();
    expect(component.drivers()).toEqual([
      { id: 4, fullName: 'Omar Nasser', isActive: true },
    ]);
  });

  it('should assign the selected truck and driver after creating a trip', () => {
    customerService.getAll.mockReturnValue(of({
      items: [{
        id: 1,
        name: 'Customer',
        phone: '123',
        email: 'customer@example.com',
        isActive: true,
      }],
      page: 1,
      pageSize: 50,
      totalCount: 1,
      totalPages: 1,
    }));
    tripService.create.mockReturnValue(of({
      id: 10,
      reference: 'TRIP-001',
    }));
    tripService.assign.mockReturnValue(of(undefined));

    component.customers.set([{
      id: 1,
      name: 'Customer',
      phone: '123',
      email: 'customer@example.com',
      isActive: true,
    }]);
    component.selectedStops.set([{
      id: 1,
      name: 'Delivery',
      type: 'Delivery',
      latitude: 0,
      longitude: 0,
      radiusMeters: 100,
      customerId: 1,
    }]);
    component.form.setValue({
      reference: 'TRIP-001',
      customerId: 1,
      customerName: 'Customer',
      customerPhone: '123',
      customerEmail: 'customer@example.com',
      plannedStart: '2026-12-20T10:00',
      expectedArrival: '2026-12-20T12:00',
      truckId: 7,
      driverId: 8,
    });

    component.submit();

    expect(tripService.assign).toHaveBeenCalledWith(10, {
      truckId: 7,
      driverId: 8,
    });
  });

  it('should create a planned trip without assignment when both fields are empty', () => {
    tripService.create.mockReturnValue(of({
      id: 11,
      reference: 'TRIP-002',
    }));

    component.customers.set([{
      id: 1,
      name: 'Customer',
      phone: '123',
      email: 'customer@example.com',
      isActive: true,
    }]);
    component.selectedStops.set([{
      id: 1,
      name: 'Delivery',
      type: 'Delivery',
      latitude: 0,
      longitude: 0,
      radiusMeters: 100,
      customerId: 1,
    }]);
    component.form.setValue({
      reference: 'TRIP-002',
      customerId: 1,
      customerName: 'Customer',
      customerPhone: '123',
      customerEmail: 'customer@example.com',
      plannedStart: '2026-12-20T10:00',
      expectedArrival: '2026-12-20T12:00',
      truckId: null,
      driverId: null,
    });

    component.submit();

    expect(tripService.create).toHaveBeenCalled();
    expect(tripService.assign).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts().at(-1)?.message).toBe('Trip created successfully.');
  });

  it('should reject a truck without a driver', () => {
    component.customers.set([{
      id: 1,
      name: 'Customer',
      phone: '123',
      email: 'customer@example.com',
      isActive: true,
    }]);
    component.selectedStops.set([{
      id: 1,
      name: 'Delivery',
      type: 'Delivery',
      latitude: 0,
      longitude: 0,
      radiusMeters: 100,
      customerId: 1,
    }]);
    component.form.setValue({
      reference: 'TRIP-003',
      customerId: 1,
      customerName: 'Customer',
      customerPhone: '123',
      customerEmail: 'customer@example.com',
      plannedStart: '2026-12-20T10:00',
      expectedArrival: '2026-12-20T12:00',
      truckId: 7,
      driverId: null,
    });

    component.submit();

    expect(tripService.create).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts().at(-1)?.message).toBe(
      'Select both a truck and a driver, or leave both empty.'
    );
  });

  it('should retry assignment without recreating the trip', () => {
    tripService.create.mockReturnValue(of({
      id: 12,
      reference: 'TRIP-004',
    }));
    tripService.assign
      .mockReturnValueOnce(throwError(() => ({ status: 409 })))
      .mockReturnValueOnce(of(undefined));

    component.customers.set([{
      id: 1,
      name: 'Customer',
      phone: '123',
      email: 'customer@example.com',
      isActive: true,
    }]);
    component.selectedStops.set([{
      id: 1,
      name: 'Delivery',
      type: 'Delivery',
      latitude: 0,
      longitude: 0,
      radiusMeters: 100,
      customerId: 1,
    }]);
    component.form.setValue({
      reference: 'TRIP-004',
      customerId: 1,
      customerName: 'Customer',
      customerPhone: '123',
      customerEmail: 'customer@example.com',
      plannedStart: '2026-12-20T10:00',
      expectedArrival: '2026-12-20T12:00',
      truckId: 7,
      driverId: 8,
    });

    component.submit();
    component.submit();

    expect(tripService.create).toHaveBeenCalledTimes(1);
    expect(tripService.assign).toHaveBeenCalledTimes(2);
  });
});
