import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, map, of, switchMap, tap } from 'rxjs';

import { CustomerResponse } from '../../../core/models/customer.models';
import { ZoneResponse } from '../../../core/models/zone.models';
import { CreateTripRequest, TripResponse } from '../../../core/models/trip.models';
import { TruckResponse } from '../../../core/models/truck.models';
import { DriverResponse } from '../../../core/models/user.models';

import { CustomerService } from '../../../core/services/customer.service';
import { ZoneService } from '../../../core/services/zone.service';
import { TripService } from '../../../core/services/trip.service';
import { TruckService } from '../../../core/services/truck.service';
import { UserService } from '../../../core/services/user.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-create-trip',
  styleUrl: './create-trip.css',
  templateUrl: './create-trip.html',
})
export class CreateTrip implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);
  private readonly zoneService = inject(ZoneService);
  private readonly tripService = inject(TripService);
  private readonly truckService = inject(TruckService);
  private readonly userService = inject(UserService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private createdTripId: number | null = null;

  // edit mode: /admin/trips/:id/edit
  readonly tripId = Number(this.route.snapshot.paramMap.get('id')) || null;
  private allCustomers: CustomerResponse[] = [];
  private editTrip: TripResponse | null = null;
  tripLoading = signal(this.tripId !== null);
  tripError = signal('');
  tripReference = signal('');

  customers = signal<CustomerResponse[]>([]);
  zones = signal<ZoneResponse[]>([]);
  trucks = signal<TruckResponse[]>([]);
  drivers = signal<DriverResponse[]>([]);
  selectedStops = signal<ZoneResponse[]>([]);
  selectedCustomerId = signal<number | null>(null);

  customersLoading = signal(true);
  zonesLoading = signal(true);
  trucksLoading = signal(true);
  driversLoading = signal(true);
  customersError = signal('');
  zonesError = signal('');
  trucksError = signal('');
  driversError = signal('');

  saving = signal(false);

  form = this.fb.group({
    reference: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(50),
      Validators.pattern(/\S/),
    ]),

    customerId: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(1),
    ]),

    customerName: this.fb.nonNullable.control('', [
      Validators.maxLength(150),
    ]),

    customerPhone: this.fb.nonNullable.control('', [
      Validators.maxLength(30),
    ]),

    customerEmail: this.fb.nonNullable.control('', [
      Validators.email,
      Validators.maxLength(256),
    ]),

    plannedStart: this.fb.nonNullable.control('', Validators.required),

    expectedArrival: this.fb.nonNullable.control('', Validators.required),

    truckId: this.fb.control<number | null>(null),

    driverId: this.fb.control<number | null>(null),
  });

  stopControl = this.fb.control<number | null>(null);

  availableZones = computed(() => {
    const customerId = this.selectedCustomerId();
    const selectedIds = this.selectedStops().map(stop => stop.id);

    if (customerId === null) {
      return [];
    }

    return this.zones().filter(zone =>
      (
        zone.type === 'Warehouse' ||
        (zone.type === 'Delivery' && zone.customerId === customerId)
      ) &&
      !selectedIds.includes(zone.id)
    );
  });

  // edit mode: the form as it was loaded, to know if anything changed
  private readonly initialValues = signal<string | null>(null);
  private readonly formValue = toSignal(this.form.valueChanges);

  private currentValues(): string {
    this.formValue();
    const { truckId, driverId, ...values } = this.form.getRawValue();
    return JSON.stringify({ ...values, stops: this.selectedStops().map(stop => stop.id) });
  }

  // create mode always has something to save
  hasChanges = computed(() =>
    this.tripId === null || this.initialValues() !== this.currentValues()
  );

  hasDeliveryStop = computed(() =>
    this.selectedStops().some(stop => stop.type === 'Delivery')
  );

  ngOnInit(): void {
    this.loadCustomers();
    this.loadZones();
    this.loadTrucks();
    this.loadDrivers();

    if (this.tripId !== null) {
      this.loadTrip(this.tripId);
    }
  }

  private loadTrip(id: number): void {
    this.tripService.getById(id).subscribe({
      next: trip => {
        this.tripReference.set(trip.reference);

        if (trip.status !== 'Planned' && trip.status !== 'Dispatched') {
          this.tripError.set('Only planned or dispatched trips can be edited.');
        } else {
          this.editTrip = trip;
          this.fillForm();
        }
        this.tripLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.tripError.set(
          err.status === 404 ? 'Trip not found.' : 'Could not load the trip.'
        );
        this.tripLoading.set(false);
      },
    });
  }

  // runs after the trip, customers and zones are all loaded
  private fillForm(): void {
    const trip = this.editTrip;

    if (!trip || this.customersLoading() || this.zonesLoading()) {
      return;
    }

    // the trip's own customer stays selectable even if it is now inactive
    if (!this.customers().some(customer => customer.id === trip.customerId)) {
      const customer = this.allCustomers.find(item => item.id === trip.customerId);
      if (customer) {
        this.customers.update(customers => [...customers, customer]);
      }
    }

    this.form.patchValue({
      reference: trip.reference,
      customerId: trip.customerId,
      customerName: trip.customerName ?? '',
      customerPhone: trip.customerPhone ?? '',
      customerEmail: trip.customerEmail ?? '',
      plannedStart: this.toLocalInput(trip.plannedStart),
      expectedArrival: this.toLocalInput(trip.expectedArrival),
    });

    this.selectedCustomerId.set(trip.customerId);

    const stops = [...trip.stops]
      .sort((a, b) => a.sequence - b.sequence)
      .map(stop => this.zones().find(zone => zone.id === stop.zoneId))
      .filter((zone): zone is ZoneResponse => !!zone);

    this.selectedStops.set(stops);
    this.initialValues.set(this.currentValues());
    this.editTrip = null;
  }

  // UTC from the API to the yyyy-MM-ddTHH:mm value of a datetime-local input
  private toLocalInput(value: string): string {
    const date = new Date(value);
    const pad = (n: number) => String(n).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  private loadCustomers(
    page = 1,
    collected: CustomerResponse[] = []
  ): void {
    this.customerService.getAll(page, 50).subscribe({
      next: result => {
        const customers = [...collected, ...result.items];

        if (page < result.totalPages) {
          this.loadCustomers(page + 1, customers);
        } else {
          this.allCustomers = customers;
          this.customers.set(
            customers.filter(customer => customer.isActive)
          );
          this.customersLoading.set(false);
          this.fillForm();
        }
      },
      error: () => {
        this.customersError.set('Could not load customers.');
        this.customersLoading.set(false);
      },
    });
  }

  private loadZones(
    page = 1,
    collected: ZoneResponse[] = []
  ): void {
    this.zoneService.getAll(page, 50).subscribe({
      next: result => {
        const zones = [...collected, ...result.items];

        if (page < result.totalPages) {
          this.loadZones(page + 1, zones);
        } else {
          this.zones.set(zones);
          this.zonesLoading.set(false);
          this.fillForm();
        }
      },
      error: () => {
        this.zonesError.set('Could not load zones.');
        this.zonesLoading.set(false);
      },
    });
  }

  private loadTrucks(
    page = 1,
    collected: TruckResponse[] = []
  ): void {
    this.truckService.getAll(page, 50).subscribe({
      next: result => {
        const trucks = [...collected, ...result.items];

        if (page < result.totalPages) {
          this.loadTrucks(page + 1, trucks);
        } else {
          this.trucks.set(
            trucks.filter(truck => truck.status === 'Available')
          );
          this.trucksLoading.set(false);
        }
      },
      error: () => {
        this.trucksError.set('Could not load available trucks.');
        this.trucksLoading.set(false);
      },
    });
  }

  private loadDrivers(): void {
    this.userService.getDrivers().subscribe({
      next: drivers => {
        this.drivers.set(
          drivers.filter(driver => driver.isActive)
        );
        this.driversLoading.set(false);
      },
      error: () => {
        this.driversError.set('Could not load active drivers.');
        this.driversLoading.set(false);
      },
    });
  }

  onCustomerChange(): void {
    const customerId = this.form.controls.customerId.value;

    const customer = this.customers().find(
      item => item.id === customerId
    );

    this.selectedCustomerId.set(customer?.id ?? null);

    this.form.patchValue({
      customerName: customer?.name ?? '',
      customerPhone: customer?.phone ?? '',
      customerEmail: customer?.email ?? '',
    });

    // Keep warehouse stops and remove incompatible delivery stops.
    this.selectedStops.update(stops =>
      customer
        ? stops.filter(stop =>
            stop.type === 'Warehouse' ||
            (stop.type === 'Delivery' &&
              stop.customerId === customer.id)
          )
        : []
    );

    this.stopControl.reset();
  }

  addStop(): void {
    const zoneId = this.stopControl.value;

    const zone = this.availableZones().find(
      item => item.id === zoneId
    );

    if (!zone) {
      return;
    }

    this.selectedStops.update(stops => [...stops, zone]);
    this.stopControl.reset();
  }

  removeStop(index: number): void {
    this.selectedStops.update(stops =>
      stops.filter((_, i) => i !== index)
    );
  }

  moveStop(index: number, direction: number): void {
    const stops = [...this.selectedStops()];
    const newIndex = index + direction;

    if (
      index < 0 ||
      index >= stops.length ||
      newIndex < 0 ||
      newIndex >= stops.length
    ) {
      return;
    }

    [stops[index], stops[newIndex]] =
      [stops[newIndex], stops[index]];

    this.selectedStops.set(stops);
  }

  submit(): void {
    if (
      this.saving() ||
      this.tripLoading() ||
      this.tripError() ||
      this.customersLoading() ||
      this.zonesLoading() ||
      this.trucksLoading() ||
      this.driversLoading() ||
      this.customersError() ||
      this.zonesError() ||
      this.trucksError() ||
      this.driversError() ||
      !this.hasChanges()
    ) {
      return;
    }


    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();

    const customer = this.customers().find(
      item => item.id === values.customerId
    );

    if (!customer) {
      this.toast.error('Please select an active customer.');
      return;
    }

    const plannedStart = new Date(values.plannedStart);
    const expectedArrival = new Date(values.expectedArrival);

    if (
      Number.isNaN(plannedStart.getTime()) ||
      Number.isNaN(expectedArrival.getTime())
    ) {
      this.toast.error('Please enter valid dates.');
      return;
    }

    if (expectedArrival <= plannedStart) {
      this.toast.error(
        'Expected arrival must be after the planned start.'
      );
      return;
    }

    if (!this.hasDeliveryStop()) {
      this.toast.error('The trip needs at least one Delivery stop.');
      return;
    }

    const stops = this.selectedStops();

    if (
      stops.some(stop =>
        stop.type === 'Restricted' ||
        (stop.type === 'Delivery' &&
          stop.customerId !== customer.id)
      )
    ) {
      this.toast.error('The trip contains an invalid stop.');
      return;
    }

    const hasTruck = values.truckId !== null;
    const hasDriver = values.driverId !== null;

    if (hasTruck !== hasDriver) {
      this.toast.error(
        'Select both a truck and a driver, or leave both empty.'
      );
      return;
    }

    const body: CreateTripRequest = {
      reference: values.reference.trim(),
      customerId: customer.id,
      customerName: values.customerName.trim() || null,
      customerPhone: values.customerPhone.trim() || null,
      customerEmail: values.customerEmail.trim() || null,
      plannedStart: plannedStart.toISOString(),
      expectedArrival: expectedArrival.toISOString(),
      zoneIds: stops.map(stop => stop.id),
    };

    if (this.tripId !== null) {
      this.saveChanges(this.tripId, body);
      return;
    }

    const shouldAssign = values.truckId !== null &&
      values.driverId !== null;

    const create$ = this.createdTripId !== null
      ? of(this.createdTripId)
      : this.tripService.create(body).pipe(
          tap(trip => (this.createdTripId = trip.id)),
          map(trip => trip.id),
        );

    this.saving.set(true);

    create$
      .pipe(
        switchMap(id =>
          shouldAssign
            ? this.tripService.assign(id, {
                truckId: values.truckId!,
                driverId: values.driverId!,
              })
            : of(undefined),
        ),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.toast.success(
            shouldAssign
              ? 'Trip created and assigned successfully.'
              : 'Trip created successfully.',
          );

          this.createdTripId = null;
          this.form.reset();
          this.selectedCustomerId.set(null);
          this.selectedStops.set([]);
          this.stopControl.reset();
        },

        error: (err: HttpErrorResponse) => {
          if (this.createdTripId !== null) {
            this.toast.error(
              err.error?.message ||
              err.error?.detail ||
              'The trip was created, but it could not be assigned. Change the truck or driver and submit again.'
            );
          } else if (err.status === 409) {
            this.toast.error('This trip reference already exists.');
          } else {
            this.toast.error(
              err.error?.message ||
              err.error?.detail ||
              'Could not create the trip. Check the data and try again.'
            );
          }
        },
      });
  }

  private saveChanges(id: number, body: CreateTripRequest): void {
    this.saving.set(true);

    this.tripService
      .update(id, body)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: trip => {
          this.toast.success('Trip updated.');
          this.router.navigate(['/admin/trips', trip.id]);
        },

        error: (err: HttpErrorResponse) => {
          if (err.status === 409) {
            this.toast.error('This trip reference already exists.');
          } else {
            this.toast.error(
              err.error?.message ||
              err.error?.detail ||
              'Could not save the trip. Check the data and try again.'
            );
          }
        },
      });
  }
}