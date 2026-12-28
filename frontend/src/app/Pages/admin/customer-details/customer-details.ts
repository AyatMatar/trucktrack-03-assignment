import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize } from 'rxjs';

import { CustomerService } from '../../../core/services/customer.service';
import { ZoneService } from '../../../core/services/zone.service';

import { CustomerResponse } from '../../../core/models/customer.models';
import { ZoneRequest, ZoneResponse } from '../../../core/models/zone.models';

import { ZoneMap } from '../../../shared/zone-map/zone-map';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  imports: [RouterLink, ReactiveFormsModule, ZoneMap],
  selector: 'app-customer-details',
  styleUrl: './customer-details.css',
  templateUrl: './customer-details.html',
})
export class CustomerDetails implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly customerService = inject(CustomerService);
  private readonly zoneService = inject(ZoneService);
  private readonly fb = inject(FormBuilder);

  customerId = 0;

  customer = signal<CustomerResponse | null>(null);
  zones = signal<ZoneResponse[]>([]);

  loading = signal(false);
  zonesLoading = signal(false);
  saving = signal(false);

  error = signal('');
  zonesError = signal('');

  showForm = signal(false);
  editingZoneId = signal<number | null>(null);

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(150),
      Validators.pattern(/\S/),
    ]),
    latitude: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    longitude: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
    radiusMeters: this.fb.control<number | null>(null, [
      Validators.required,
    ]),
  });

  ngOnInit(): void {
    this.customerId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(this.customerId) || this.customerId <= 0) {
      this.error.set('Invalid customer ID.');
      return;
    }

    this.loadCustomer();
  }

  loadCustomer(): void {
    this.loading.set(true);
    this.error.set('');

    this.customerService
      .getById(this.customerId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.customer.set(response);
          this.loadZones();
        },
        error: () => {
          this.error.set('Failed to load customer.');
        },
      });
  }

  loadZones(): void {
    this.zonesLoading.set(true);
    this.zonesError.set('');
    this.loadZonePage(1, []);
  }

  private loadZonePage(
    page: number,
    collectedZones: ZoneResponse[]
  ): void {
    this.zoneService
      .getByCustomer(this.customerId, page, 50)
      .subscribe({
        next: (response) => {
          const allZones = [...collectedZones, ...response.items];

          if (page < response.totalPages) {
            this.loadZonePage(page + 1, allZones);
          } else {
            this.zones.set(allZones);
            this.zonesLoading.set(false);
          }
        },
        error: () => {
          this.zonesError.set('Failed to load delivery zones.');
          this.zonesLoading.set(false);
        },
      });
  }

  openCreateForm(): void {
    this.editingZoneId.set(null);
    this.form.reset();
    this.showForm.set(true);
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingZoneId.set(null);
    this.form.reset();
  }

  editZone(zone: ZoneResponse): void {
    this.editingZoneId.set(zone.id);

    this.form.reset({
      name: zone.name,
      latitude: zone.latitude,
      longitude: zone.longitude,
      radiusMeters: zone.radiusMeters,
    });

    this.showForm.set(true);
  }

  onCenterPicked(center: {
    latitude: number;
    longitude: number;
  }): void {
    this.form.patchValue({
      latitude: center.latitude,
      longitude: center.longitude,
    });

    this.form.controls.latitude.markAsTouched();
    this.form.controls.longitude.markAsTouched();
  }

  saveZone(): void {
    if (this.form.invalid || this.saving() || !this.customer()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();

    if (
      values.latitude === null ||
      values.longitude === null ||
      values.radiusMeters === null ||
      values.radiusMeters <= 0
    ) {
      this.toast.error(
        'Select a location and enter a positive radius.'
      );
      return;
    }

    const body: ZoneRequest = {
      name: values.name.trim(),
      type: 'Delivery',
      latitude: values.latitude,
      longitude: values.longitude,
      radiusMeters: values.radiusMeters,
      customerId: this.customerId,
    };

    const id = this.editingZoneId();

    this.saving.set(true);

    const request: Observable<ZoneResponse | void> =
      id === null
        ? this.zoneService.create(body)
        : this.zoneService.update(id, body);

    request
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(id === null ? 'Delivery zone created.' : 'Delivery zone updated.');
          this.cancelForm();
          this.loadZones();
        },
        error: () => {
          this.toast.error(
            id === null
              ? 'Failed to create delivery zone.'
              : 'Failed to update delivery zone.'
          );
        },
      });
  }

  deleteZone(zone: ZoneResponse): void {
    if (this.saving()) return;

    if (!confirm(`Delete ${zone.name}?`)) return;

    this.saving.set(true);

    this.zoneService
      .delete(zone.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(`${zone.name} deleted.`);
          this.cancelForm();
          this.loadZones();
        },
        error: () => {
          this.toast.error('Failed to delete delivery zone.');
        },
      });
  }
}