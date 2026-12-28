import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DriverDashboardCards } from './driver-dashboard';
import { DashboardService } from '../../../core/services/dashboard.service';
import { MyTripsService } from '../../../core/services/my-trip.service';

describe('DriverDashboardCards', () => {
  let component: DriverDashboardCards;
  let fixture: ComponentFixture<DriverDashboardCards>;

  const now = new Date().toISOString();
  const trip = (id: number, status: string) => ({
    id, reference: `TRK-${id}`, customerName: 'Customer', truckPlateNumber: '22-10101',
    plannedStart: now, expectedArrival: now, status,
  });

  const dashboardService = {
    getMyDashboard: vi.fn().mockReturnValue(of({
      tripsThisMonth: 2, deliveredThisMonth: 3, onTimeRate: 33.3, openAlerts: 1, totalAlerts: 2,
    })),
  };
  const myTripsService = {
    getMyTrips: vi.fn().mockReturnValue(of({
      items: [trip(1, 'Delivered'), trip(2, 'Dispatched')], page: 1, pageSize: 50, totalCount: 2, totalPages: 1,
    })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DriverDashboardCards],
      providers: [
        { provide: DashboardService, useValue: dashboardService },
        { provide: MyTripsService, useValue: myTripsService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DriverDashboardCards);
    component = fixture.componentInstance;
    component.load();
    component.loadTrips();
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should show the month numbers', () => {
    expect(component.stats()?.tripsThisMonth).toBe(2);
    expect(component.onTimeCount()).toBe(1);
  });

  it('should count delivered trips over the last 6 weeks', () => {
    const weeks = component.weeks();
    expect(weeks.length).toBe(6);
    expect(weeks.reduce((sum, week) => sum + week.count, 0)).toBe(1);
  });

  it('should draw the donut and the weekly line', () => {
    expect(component.donut().ticks.length).toBeGreaterThan(0);
    expect(component.chart().points.length).toBe(6);
  });
});
