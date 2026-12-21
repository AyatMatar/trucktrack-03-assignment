import { Component , DestroyRef, OnInit, inject, signal} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { RouterLink } from '@angular/router';

import {
  TripListResponse,
  TripListQuery,
  TripStatus,
  TripSortBy,
} from '../../../core/models/trip.models';

import { CustomerResponse } from '../../../core/models/customer.models';
import { TruckResponse } from '../../../core/models/truck.models';
import { TripService } from '../../../core/services/trip.service';
import { CustomerService } from '../../../core/services/customer.service';
import { TruckService } from '../../../core/services/truck.service';
import { DriverResponse } from '../../../core/models/user.models';
import { UserService } from '../../../core/services/user.service';

@Component({
  imports: [ReactiveFormsModule, DatePipe, RouterLink],
  selector: 'app-trips',
  styleUrl: './trips.css',
  templateUrl: './trips.html',
})
export class Trips implements OnInit {
  private readonly tripService = inject(TripService);
  private readonly customerService = inject(CustomerService);
  private readonly truckService = inject(TruckService);
  private readonly userService = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly trips = signal<TripListResponse[]>([]);
  readonly customers = signal<CustomerResponse[]>([]);
  readonly trucks = signal<TruckResponse[]>([]);
  readonly drivers = signal<DriverResponse[]>([]);

  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly filterError = signal('');
  readonly customerError = signal('');
  readonly truckError = signal('');
  readonly driverError = signal('');

  readonly dispatchingId = signal<number | null>(null);
  readonly actionError = signal('');
  readonly actionSuccess = signal('');

  readonly statuses: TripStatus[] = [
    'Planned',
    'Dispatched',
    'InTransit',
    'Delivered',
    'Completed',
    'Cancelled',
  ];

  readonly sortBy = signal<TripSortBy>('plannedStart');
  readonly sortDescending = signal(true);

  readonly form = this.fb.group({
    searchTerm: this.fb.nonNullable.control(''),
    status: this.fb.nonNullable.control<TripStatus | ''>(''),
    customerId: this.fb.control<number | null>(null),
    driverId: this.fb.control<number | null>(null),
    truckId: this.fb.control<number | null>(null),
    fromDate: this.fb.nonNullable.control(''),
    toDate: this.fb.nonNullable.control(''),
  });

  private appliedFilters = this.form.getRawValue();

  ngOnInit(): void {
    this.loadTrips();
    this.loadCustomers();
    this.loadTrucks();
    this.loadDrivers();
  }

  applyFilters(): void {
    if (this.loading()) return;

    this.filterError.set('');

    const values = this.form.getRawValue();

    if (
      values.fromDate &&
      values.toDate &&
      values.fromDate > values.toDate
    ) {
      this.filterError.set(
        'From date must be before or equal to To date.',
      );
      return;
    }

    if (
      values.driverId !== null &&
      (!Number.isInteger(values.driverId) || values.driverId <= 0)
    ) {
      this.filterError.set('Enter a valid driver ID.');
      return;
    }

    this.appliedFilters = values;
    this.currentPage.set(1);
    this.loadTrips();
  }

  resetFilters(): void {
    if (this.loading()) return;

    this.form.reset();
    this.applyFilters();
  }

  changeSort(field: TripSortBy): void {
    if (this.loading()) return;

    if (this.sortBy() === field) {
      this.sortDescending.update((value) => !value);
    } else {
      this.sortBy.set(field);
      this.sortDescending.set(false);
    }

    this.currentPage.set(1);
    this.loadTrips();
  }

  previousPage(): void {
    if (this.currentPage() > 1 && !this.loading()) {
      this.currentPage.update((page) => page - 1);
      this.loadTrips();
    }
  }

  nextPage(): void {
    if (
      this.currentPage() < this.totalPages() &&
      !this.loading()
    ) {
      this.currentPage.update((page) => page + 1);
      this.loadTrips();
    }
  }

  dispatch(trip: TripListResponse): void {
    if (this.loading() || this.dispatchingId() !== null) return;

    this.actionError.set('');
    this.actionSuccess.set('');

    if (
      trip.status !== 'Planned' ||
      trip.driverId === null ||
      trip.truckId === null
    ) {
      this.actionError.set(
        'A truck and a driver must be assigned before dispatching.',
      );
      return;
    }

    this.dispatchingId.set(trip.id);

    this.tripService
      .dispatch(trip.id)
      .pipe(
        finalize(() => this.dispatchingId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (dispatched) => {
          this.trips.update((items) =>
            items.map((item) =>
              item.id === trip.id
                ? { ...item, status: dispatched.status }
                : item,
            ),
          );
          this.actionSuccess.set(
            `Trip ${trip.reference} dispatched. The driver has been notified.`,
          );
        },
        error: (err: HttpErrorResponse) => {
          this.actionError.set(
            err.error?.message ||
            err.error?.detail ||
            err.error?.title ||
            'Could not dispatch the trip.',
          );
        },
      });
  }

  loadTrips(): void {
    if (this.loading()) return;

    this.loading.set(true);
    this.error.set('');

    const values = this.appliedFilters;

    const query: TripListQuery = {
      page: this.currentPage(),
      pageSize: this.pageSize(),
      searchTerm: values.searchTerm.trim() || undefined,
      status: values.status || undefined,
      customerId: values.customerId ?? undefined,
      driverId: values.driverId ?? undefined,
      truckId: values.truckId ?? undefined,
      fromDate: values.fromDate || undefined,
      toDate: values.toDate || undefined,
      sortBy: this.sortBy(),
      sortDescending: this.sortDescending(),
    };

    this.tripService
      .getAll(query)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.trips.set(response.items);
          this.currentPage.set(response.page);
          this.totalCount.set(response.totalCount);
          this.totalPages.set(response.totalPages);
        },
        error: () => {
          this.trips.set([]);
          this.totalCount.set(0);
          this.totalPages.set(0);
          this.error.set('Failed to load trips.');
        },
      });
  }

  private loadCustomers(page = 1): void {
    this.customerService
      .getAll(page, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.customers.update((items) => [
            ...items,
            ...response.items,
          ]);

          if (page < response.totalPages) {
            this.loadCustomers(page + 1);
          }
        },
        error: () => {
          this.customerError.set('Failed to load customers.');
        },
      });
  }

  private loadTrucks(page = 1): void {
    this.truckService
      .getAll(page, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.trucks.update((items) => [
            ...items,
            ...response.items,
          ]);

          if (page < response.totalPages) {
            this.loadTrucks(page + 1);
          }
        },
        error: () => {
          this.truckError.set('Failed to load trucks.');
        },
      });
  }
    private loadDrivers(): void {
    this.userService
      .getDrivers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.drivers.set(response);
        },
        error: () => {
          this.driverError.set('Failed to load drivers.');
        },
      });
  }
}