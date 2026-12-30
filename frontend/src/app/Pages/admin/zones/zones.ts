import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, Subject, debounceTime, finalize } from 'rxjs';
import { ZoneService } from '../../../core/services/zone.service';
import { ZoneRequest, ZoneResponse, ZoneType } from '../../../core/models/zone.models';
import { ZoneMap } from '../../../shared/zone-map/zone-map';
import { CustomerService } from '../../../core/services/customer.service';
import { CustomerResponse } from '../../../core/models/customer.models';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { pageList } from '../../../shared/paging';

@Component({
  imports: [ReactiveFormsModule, ZoneMap, FormsModule, DecimalPipe, RouterLink],
  selector: 'app-zones',
  styleUrls: [
    '../../../shared/styles/admin-page.css',
    '../../../shared/styles/admin-dialog.css',
    './zones.css',
  ],
  templateUrl: './zones.html',
})
export class Zones implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly confirmService = inject(ConfirmService);
  private readonly zoneService = inject(ZoneService);
  private readonly fb = inject(FormBuilder);
private readonly customerService = inject(CustomerService);
  private readonly formDialog = viewChild<ElementRef<HTMLDialogElement>>('formDialog');
  readonly formError = signal('');

  readonly typeTabs: { value: '' | ZoneType; label: string }[] = [
    { value: '', label: 'All' },
    { value: 'Delivery', label: 'Delivery' },
    { value: 'Warehouse', label: 'Warehouse' },
    { value: 'Restricted', label: 'Restricted' },
  ];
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

  showForm = signal(false);
  editingZoneId = signal<number | null>(null);

  readonly pages = computed(() => pageList(this.currentPage(), this.totalPages()));
  readonly from = computed(() =>
    this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  readonly to = computed(() => Math.min(this.currentPage() * this.pageSize(), this.totalCount()));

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

  // edit popup: the zone as it was opened, so Save is off until something changes
  private readonly initialZone = signal<string | null>(null);
  private readonly formValue = toSignal(this.form.valueChanges);

  hasChanges = computed(() => {
    this.formValue();
    return this.editingZoneId() === null || JSON.stringify(this.form.getRawValue()) !== this.initialZone();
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
    this.showForm.set(true);
    this.formDialog()?.nativeElement.showModal();
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingZoneId.set(null);
    this.formError.set('');
    this.form.reset();
    const dialog = this.formDialog()?.nativeElement;
    if (dialog?.open) dialog.close();
  }

  // A click on the dark backdrop closes the popup.
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.formDialog()?.nativeElement) this.cancelForm();
  }

  sortIcon(col: string): string {
    if (this.sortBy() !== col) return 'bi bi-arrow-down-up';
    return this.sortDescending() ? 'bi bi-arrow-down' : 'bi bi-arrow-up';
  }

  typeColor(type: ZoneType): string {
    return type === 'Delivery' ? 'green' : type === 'Warehouse' ? 'blue' : 'red';
  }

  customerName(id: number): string {
    return this.customers().find((c) => c.id === id)?.name ?? 'Customer #' + id;
  }

  goTo(page: number): void {
    if (page !== this.currentPage() && !this.loading() && !this.saving()) {
      this.currentPage.set(page);
      this.loadZones();
    }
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
    this.initialZone.set(JSON.stringify(this.form.getRawValue()));

    this.formError.set('');
    this.showForm.set(true);
    this.formDialog()?.nativeElement.showModal();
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
    if (!this.hasChanges()) return;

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
      this.formError.set('Select a location on the map and enter a positive radius.');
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

    const request: Observable<ZoneResponse | void> = id === null
      ? this.zoneService.create(body)
      : this.zoneService.update(id, body);

    request
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(id === null ? 'Zone created.' : 'Zone updated.');
          this.cancelForm();
          this.loadZones();
        },
        error: () => {
          // Shown inside the popup, a toast would sit behind it.
          this.formError.set(id === null ? 'Failed to create zone.' : 'Failed to update zone.');
        },
      });
  }

  async deleteZone(zone: ZoneResponse): Promise<void> {
    if (this.saving() || zone.type === 'Delivery') return;

    if (!(await this.confirmService.ask({ title: 'Delete zone', message: `Delete ${zone.name}? This cannot be undone.`, confirmText: 'Delete' }))) return;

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
          this.toast.error('Failed to delete zone.');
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