import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, map, of, switchMap, tap } from 'rxjs';

import { CustomerResponse } from '../../../core/models/customer.models';
import { ZoneResponse } from '../../../core/models/zone.models';
import { CreateTripRequest } from '../../../core/models/trip.models';
import { TruckResponse } from '../../../core/models/truck.models';
import { DriverResponse } from '../../../core/models/user.models';

import { CustomerService } from '../../../core/services/customer.service';
import { ZoneService } from '../../../core/services/zone.service';
import { TripService } from '../../../core/services/trip.service';
import { TruckService } from '../../../core/services/truck.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-create-trip',
  styleUrl: './create-trip.css',
  templateUrl: './create-trip.html',
})
export class CreateTrip implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);
  private readonly zoneService = inject(ZoneService);
  private readonly tripService = inject(TripService);
  private readonly truckService = inject(TruckService);
  private readonly userService = inject(UserService);
  private createdTripId: number | null = null;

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
  error = signal('');
  success = signal('');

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

  hasDeliveryStop = computed(() =>
    this.selectedStops().some(stop => stop.type === 'Delivery')
  );

  ngOnInit(): void {
    this.loadCustomers();
    this.loadZones();
    this.loadTrucks();
    this.loadDrivers();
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
          this.customers.set(
            customers.filter(customer => customer.isActive)
          );
          this.customersLoading.set(false);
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
    this.error.set('');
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
    this.error.set('');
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
      this.customersLoading() ||
      this.zonesLoading() ||
      this.trucksLoading() ||
      this.driversLoading() ||
      this.customersError() ||
      this.zonesError() ||
      this.trucksError() ||
      this.driversError()
    ) {
      return;
    }

    this.error.set('');
    this.success.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();

    const customer = this.customers().find(
      item => item.id === values.customerId
    );

    if (!customer) {
      this.error.set('Please select an active customer.');
      return;
    }

    const plannedStart = new Date(values.plannedStart);
    const expectedArrival = new Date(values.expectedArrival);

    if (
      Number.isNaN(plannedStart.getTime()) ||
      Number.isNaN(expectedArrival.getTime())
    ) {
      this.error.set('Please enter valid dates.');
      return;
    }

    if (expectedArrival <= plannedStart) {
      this.error.set(
        'Expected arrival must be after the planned start.'
      );
      return;
    }

    if (!this.hasDeliveryStop()) {
      this.error.set('The trip needs at least one Delivery stop.');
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
      this.error.set('The trip contains an invalid stop.');
      return;
    }

    const hasTruck = values.truckId !== null;
    const hasDriver = values.driverId !== null;

    if (hasTruck !== hasDriver) {
      this.error.set(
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
          this.success.set(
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
            this.error.set(
              err.error?.message ||
              err.error?.detail ||
              'The trip was created, but it could not be assigned. Change the truck or driver and submit again.'
            );
          } else if (err.status === 409) {
            this.error.set('This trip reference already exists.');
          } else {
            this.error.set(
              err.error?.message ||
              err.error?.detail ||
              'Could not create the trip. Check the data and try again.'
            );
          }
        },
      });
  }
}