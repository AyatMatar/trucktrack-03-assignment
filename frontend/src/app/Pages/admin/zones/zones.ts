import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, Subject, debounceTime, finalize } from 'rxjs';
import { ZoneService } from '../../../core/services/zone.service';
import { ZoneRequest, ZoneResponse, ZoneType } from '../../../core/models/zone.models';
import { ZoneMap } from '../../../shared/zone-map/zone-map';
import { CustomerService } from '../../../core/services/customer.service';
import { CustomerResponse } from '../../../core/models/customer.models';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  imports: [ReactiveFormsModule, ZoneMap,FormsModule],
  selector: 'app-zones',
  styleUrl: './zones.css',
  templateUrl: './zones.html',
})
export class Zones implements OnInit {
  private readonly zoneService = inject(ZoneService);
  private readonly fb = inject(FormBuilder);
private readonly customerService = inject(CustomerService);
readonly search = signal('');
  readonly typeFilter = signal('');
  readonly customerFilter = signal<number | null>(null);
  readonly sortBy = signal('name');
  readonly sortDescending = signal(false);
  readonly customers = signal<CustomerResponse[]>([]);
  private readonly search$ = new Subject<void>();
  zones = signal<ZoneResponse[]>([]);
  currentPage = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);
  totalPages = signal(0);

  loading = signal(false);
  saving = signal(false);
  error = signal('');
  formError = signal('');
  actionError = signal('');

  showForm = signal(false);
  editingZoneId = signal<number | null>(null);

  readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.maxLength(150),
      Validators.pattern(/\S/),
    ]),
    type: this.fb.nonNullable.control<ZoneType>('Warehouse', [
      Validators.required,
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
    constructor() {
    this.search$
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadZones();
      });
  }

  onSearch(v: string): void {
    this.search.set(v);
    this.search$.next();
  }

  onTypeChange(v: string): void {
    this.typeFilter.set(v);
    this.currentPage.set(1);
    this.loadZones();
  }

  onCustomerChange(v: number | null): void {
    this.customerFilter.set(v);
    this.currentPage.set(1);
    this.loadZones();
  }

  sort(col: string): void {
    this.sortDescending.set(this.sortBy() === col ? !this.sortDescending() : false);
    this.sortBy.set(col);
    this.currentPage.set(1);
    this.loadZones();
  }
 

  ngOnInit(): void {
     this.customerService.getAll(1, 50).subscribe({
      next: (r) => this.customers.set(r.items),
    });
    this.loadZones();
  }

  loadZones(): void {
    this.loading.set(true);
    this.error.set('');

    this.zoneService
      .getPage({
        page: this.currentPage(),
        pagesize: this.pageSize(),
        searchTerm: this.search(),
        type: this.typeFilter(),
        customerId: this.customerFilter(),
        sortBy: this.sortBy(),
        sortDescending: this.sortDescending(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.zones.set(response.items);
          this.currentPage.set(response.page);
          this.totalCount.set(response.totalCount);
          this.totalPages.set(response.totalPages);

          if (response.items.length === 0 && this.currentPage() > 1) {
            this.currentPage.update(page => page - 1);
            this.loadZones();
          }
        },
        error: () => {
          this.error.set('Failed to load zones.');
        },
      });
  }

  openCreateForm(): void {
    this.editingZoneId.set(null);
    this.form.reset();
    this.formError.set('');
    this.actionError.set('');
    this.showForm.set(true);
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingZoneId.set(null);
    this.form.reset();
    this.formError.set('');
  }

  editZone(zone: ZoneResponse): void {
    if (zone.type === 'Delivery') return;

    this.editingZoneId.set(zone.id);

    this.form.reset({
      name: zone.name,
      type: zone.type,
      latitude: zone.latitude,
      longitude: zone.longitude,
      radiusMeters: zone.radiusMeters,
    });

    this.formError.set('');
    this.actionError.set('');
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
    if (this.form.invalid || this.saving()) {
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
      this.formError.set('Select a location and enter a positive radius.');
      return;
    }

    if (values.type === 'Delivery') {
      this.formError.set('Delivery zones must be managed from the customer page.');
      return;
    }

    const body: ZoneRequest = {
      name: values.name.trim(),
      type: values.type,
      latitude: values.latitude,
      longitude: values.longitude,
      radiusMeters: values.radiusMeters,
      customerId: null,
    };

    const id = this.editingZoneId();

    this.saving.set(true);
    this.formError.set('');

    const request: Observable<ZoneResponse | void> = id === null
      ? this.zoneService.create(body)
      : this.zoneService.update(id, body);

    request
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.cancelForm();
          this.loadZones();
        },
        error: () => {
          this.formError.set(
            id === null
              ? 'Failed to create zone.'
              : 'Failed to update zone.'
          );
        },
      });
  }

  deleteZone(zone: ZoneResponse): void {
    if (this.saving() || zone.type === 'Delivery') return;

    if (!confirm(`Delete ${zone.name}?`)) return;

    this.saving.set(true);
    this.actionError.set('');

    this.zoneService
      .delete(zone.id)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.cancelForm();
          this.loadZones();
        },
        error: () => {
          this.actionError.set('Failed to delete zone.');
        },
      });
  }

  previousPage(): void {
    if (this.currentPage() > 1 && !this.loading() && !this.saving()) {
      this.currentPage.update(page => page - 1);
      this.loadZones();
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages() && !this.loading() && !this.saving()) {
      this.currentPage.update(page => page + 1);
      this.loadZones();
    }
  }
}