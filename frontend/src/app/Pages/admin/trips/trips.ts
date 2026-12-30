import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription, debounceTime, finalize } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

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
import { ToastService } from '../../../core/services/toast.service';
import { pageList } from '../../../shared/paging';
import { Reports } from '../reports/reports';

@Component({
  imports: [ReactiveFormsModule, DatePipe, RouterLink, Reports],
  selector: 'app-trips',
  styleUrls: [
    '../../../shared/styles/admin-page.css',
    '../../../shared/styles/admin-filters.css',
    '../../../shared/styles/admin-dialog.css',
    './trips.css',
  ],
  templateUrl: './trips.html',
})
export class Trips implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly tripService = inject(TripService);
  private readonly customerService = inject(CustomerService);
  private readonly truckService = inject(TruckService);
  private readonly userService = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly exportDialog = viewChild<ElementRef<HTMLDialogElement>>('exportDialog');
  private readonly reports = viewChild(Reports);

  constructor() {
    // /admin/reports sends the user here with ?export=1: open the export popup straight away
    afterNextRender(() => {
      if (this.route.snapshot.queryParamMap.has('export')) {
        this.openExport();
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      }
    });
  }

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

  readonly statuses: TripStatus[] = [
    'Planned',
    'Dispatched',
    'InTransit',
    'Delivered',
    'Completed',
    'Cancelled',
  ];

  readonly statusTabs: { value: TripStatus | ''; label: string }[] = [
    { value: '', label: 'All' },
    ...this.statuses.map((value) => ({ value, label: this.statusLabel(value) })),
  ];

  readonly columns: { key: TripSortBy; label: string }[] = [
    { key: 'reference', label: 'Reference' },
    { key: 'customerName', label: 'Customer' },
    { key: 'driverName', label: 'Driver' },
    { key: 'truckPlateNumber', label: 'Truck' },
    { key: 'plannedStart', label: 'Start (UTC)' },
    { key: 'expectedArrival', label: 'Arrival (UTC)' },
    { key: 'status', label: 'Status' },
  ];

  readonly from = computed(() =>
    this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  readonly to = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.totalCount()),
  );

  readonly pages = computed(() => pageList(this.currentPage(), this.totalPages()));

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

  // Filters the list is showing now.
  private readonly applied = signal(this.form.getRawValue());
  private loadSub?: Subscription;

  readonly filtersOpen = signal(false);

  // The extra filters in use, shown as chips under the search.
  readonly chips = computed(() => {
    const f = this.applied();
    const list: { key: 'customerId' | 'driverId' | 'truckId' | 'dates'; label: string }[] = [];
    if (f.customerId !== null) {
      list.push({ key: 'customerId', label: 'Customer: ' + (this.customers().find((c) => c.id === f.customerId)?.name ?? f.customerId) });
    }
    if (f.driverId !== null) {
      list.push({ key: 'driverId', label: 'Driver: ' + (this.drivers().find((d) => d.id === f.driverId)?.fullName ?? f.driverId) });
    }
    if (f.truckId !== null) {
      list.push({ key: 'truckId', label: 'Truck: ' + (this.trucks().find((t) => t.id === f.truckId)?.plateNumber ?? f.truckId) });
    }
    if (f.fromDate || f.toDate) {
      list.push({ key: 'dates', label: 'Dates: ' + this.shortDate(f.fromDate) + ' – ' + this.shortDate(f.toDate) });
    }
    return list;
  });

  readonly hasAnyFilter = computed(() => {
    const f = this.applied();
    return this.chips().length > 0 || f.searchTerm.trim() !== '' || f.status !== '';
  });

  ngOnInit(): void {
    // Every change filters the list on its own, no Apply button.
    this.form.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyFilters());

    this.loadTrips();
    this.loadCustomers();
    this.loadTrucks();
    this.loadDrivers();
  }

  applyFilters(): void {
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

    if (JSON.stringify(values) === JSON.stringify(this.applied())) return;

    this.applied.set(values);
    this.currentPage.set(1);
    this.loadTrips();
  }

  resetFilters(): void {
    this.form.reset();
    this.applyFilters();
  }

  removeChip(key: 'customerId' | 'driverId' | 'truckId' | 'dates'): void {
    if (key === 'dates') {
      this.form.patchValue({ fromDate: '', toDate: '' });
    } else {
      this.form.controls[key].setValue(null);
    }
  }

  private shortDate(value: string): string {
    if (!value) return '…';
    return new Date(value + 'T00:00:00Z').toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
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

  setStatus(status: TripStatus | ''): void {
    this.form.controls.status.setValue(status);
    this.applyFilters();
  }

  statusColor(status: TripStatus): string {
    const colors: Record<TripStatus, string> = {
      Planned: '',
      Dispatched: 'sky',
      InTransit: 'blue',
      Delivered: 'orange',
      Completed: 'green',
      Cancelled: 'red',
    };
    return colors[status];
  }

  statusLabel(status: TripStatus): string {
    return status === 'InTransit' ? 'In transit' : status;
  }

  openExport(): void {
    const { fromDate, toDate } = this.applied();
    this.reports()?.setRange(fromDate, toDate);
    this.exportDialog()?.nativeElement.showModal();
  }

  closeExport(): void {
    const dialog = this.exportDialog()?.nativeElement;
    if (dialog?.open) dialog.close();
  }

  // A click on the dark backdrop closes the popup.
  onExportClick(event: MouseEvent): void {
    if (event.target === this.exportDialog()?.nativeElement) this.closeExport();
  }

  goTo(page: number): void {
    if (page !== this.currentPage() && page >= 1 && page <= this.totalPages() && !this.loading()) {
      this.currentPage.set(page);
      this.loadTrips();
    }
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


    if (
      trip.status !== 'Planned' ||
      trip.driverId === null ||
      trip.truckId === null
    ) {
      this.toast.error(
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
          this.toast.success(
            `Trip ${trip.reference} dispatched. The driver has been notified.`,
          );
        },
        error: (err: HttpErrorResponse) => {
          this.toast.error(
            err.error?.message ||
            err.error?.detail ||
            err.error?.title ||
            'Could not dispatch the trip.',
          );
        },
      });
  }

  loadTrips(): void {
    // A newer request replaces one still running.
    this.loadSub?.unsubscribe();

    this.loading.set(true);
    this.error.set('');

    const values = this.applied();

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

    this.loadSub = this.tripService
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