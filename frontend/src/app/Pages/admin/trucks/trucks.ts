import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, Subject, debounceTime, finalize, switchMap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PageResult } from '../../../core/models/page-result.models';
import {
  TruckRequest,
  TruckResponse,
  TruckStatus,
} from '../../../core/models/truck.models';
import { TruckService } from '../../../core/services/truck.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { pageList } from '../../../shared/paging';

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

@Component({
  imports: [ReactiveFormsModule,FormsModule],
  selector: 'app-trucks',
  styleUrls: [
    '../../../shared/styles/admin-page.css',
    '../../../shared/styles/admin-dialog.css',
    './trucks.css',
  ],
  templateUrl: './trucks.html',
})
export class Trucks implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly confirmService = inject(ConfirmService);
  private readonly truckService = inject(TruckService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly imageInput = viewChild<ElementRef<HTMLInputElement>>('imageInput');
  private readonly formDialog = viewChild<ElementRef<HTMLDialogElement>>('formDialog');

  readonly showForm = signal(false);
  readonly editingTruckId = signal<number | null>(null);
  readonly editingPhotoUrl = signal('');
  readonly selectedImage = signal<File | null>(null);
  readonly trucks = signal<TruckResponse[]>([]);
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly imageError = signal('');
  readonly formError = signal('');
  readonly brokenPhotos = signal(new Set<number>());
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly sortBy = signal('plateNumber');
  readonly sortDescending = signal(false);
  private readonly search$ = new Subject<void>();

  readonly statusTabs: { value: '' | TruckStatus; label: string }[] = [
    { value: '', label: 'All' },
    { value: 'Available', label: 'Available' },
    { value: 'OnTrip', label: 'On trip' },
    { value: 'Maintenance', label: 'Maintenance' },
  ];

  readonly columns = [
    { key: 'plateNumber', label: 'Truck' },
    { key: 'model', label: 'Model' },
    { key: 'capacitytons', label: 'Capacity' },
    { key: 'status', label: 'Status' },
  ];

  readonly pages = computed(() => pageList(this.currentPage(), this.totalPages()));
  readonly from = computed(() =>
    this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  readonly to = computed(() => Math.min(this.currentPage() * this.pageSize(), this.totalCount()));

  readonly form = this.fb.nonNullable.group({
    plateNumber: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/\S/)]],
    model: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    capacityTons: [0, [Validators.required, Validators.min(0.01)]],
    status: ['Available' as TruckStatus, Validators.required],
  });
  constructor() {
    this.search$
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadTrucks();
      });
  }

  onSearch(v: string): void {
    this.search.set(v);
    this.search$.next();
  }

  onStatusChange(v: string): void {
    this.statusFilter.set(v);
    this.currentPage.set(1);
    this.loadTrucks();
  }

  sort(col: string): void {
    this.sortDescending.set(this.sortBy() === col ? !this.sortDescending() : false);
    this.sortBy.set(col);
    this.currentPage.set(1);
    this.loadTrucks();
  }
  ngOnInit(): void {
    this.loadTrucks();
  }

  openCreateForm(): void {
    this.editingTruckId.set(null);
    this.editingPhotoUrl.set('');
    this.selectedImage.set(null);
    this.imageError.set('');
    this.form.reset({
      plateNumber: '',
      model: '',
      capacityTons: 0,
      status: 'Available',
    });
    this.formError.set('');
    this.showForm.set(true);
    this.formDialog()?.nativeElement.showModal();
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingTruckId.set(null);
    this.editingPhotoUrl.set('');
    this.selectedImage.set(null);
    this.imageError.set('');
    this.formError.set('');
    this.form.reset();
    if (this.imageInput()) {
      this.imageInput()!.nativeElement.value = '';
    }
    const dialog = this.formDialog()?.nativeElement;
    if (dialog?.open) dialog.close();
  }

  // A click on the dark backdrop closes the popup.
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.formDialog()?.nativeElement) this.cancelForm();
  }

  editTruck(truck: TruckResponse): void {
    this.editingTruckId.set(truck.id);
    this.editingPhotoUrl.set(truck.photoUrl);
    this.selectedImage.set(null);
    this.imageError.set('');
    this.form.reset({
      plateNumber: truck.plateNumber,
      model: truck.model,
      capacityTons: truck.capacityTons,
      status: truck.status,
    });
    this.formError.set('');
    this.showForm.set(true);
    this.formDialog()?.nativeElement.showModal();
  }

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.imageError.set('');

    if (!file) {
      this.selectedImage.set(null);
      return;
    }

    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_IMAGE_EXTENSIONS.includes(extension)) {
      this.selectedImage.set(null);
      this.imageError.set('Only .jpg, .jpeg, .png and .webp images are allowed.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      this.selectedImage.set(null);
      this.imageError.set('Image must be 2 MB or smaller.');
      return;
    }

    this.selectedImage.set(file);
  }

  saveTruck(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const values = this.form.getRawValue();
    const body: TruckRequest = {
      plateNumber: values.plateNumber.trim(),
      model: values.model.trim(),
      capacityTons: values.capacityTons,
      status: values.status,
      photoUrl: this.editingPhotoUrl() || null,
    };
    const file = this.selectedImage();
    const request = file
      ? this.truckService.uploadImage(file).pipe(
          switchMap((response) =>
            this.persistTruck({ ...body, photoUrl: response.imageUrl }),
          ),
        )
      : this.persistTruck(body);

    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
      next: () => {
        this.toast.success(this.editingTruckId() === null ? 'Truck created.' : 'Truck updated.');
        this.cancelForm();
        this.loadTrucks();
      },
      error: (error: HttpErrorResponse) => {
        // Shown inside the popup, a toast would sit behind it.
        this.formError.set(
          error.status === 409
            ? 'A truck with this plate number already exists.'
            : error.status === 400
              ? 'Check the truck details and try again.'
              : 'Failed to save the truck.',
        );
      },
    });
  }

  async deleteTruck(truck: TruckResponse): Promise<void> {
    if (this.saving()) return;
    if (!(await this.confirmService.ask({ title: 'Delete truck', message: `Delete truck ${truck.plateNumber}? This cannot be undone.`, confirmText: 'Delete' }))) return;

    this.saving.set(true);
    this.truckService
      .delete(truck.id)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success(`Truck ${truck.plateNumber} deleted.`);
          this.cancelForm();
          this.loadTrucks();
        },
        error: (error: HttpErrorResponse) => {
          this.toast.error(
            error.status === 409
              ? 'This truck has trips and cannot be deleted.'
              : 'Failed to delete the truck.',
          );
        },
      });
  }

  previousPage(): void {
    if (this.currentPage() > 1 && !this.loading() && !this.saving()) {
      this.currentPage.update((page) => page - 1);
      this.loadTrucks();
    }
  }

  goTo(page: number): void {
    if (page !== this.currentPage() && !this.loading() && !this.saving()) {
      this.currentPage.set(page);
      this.loadTrucks();
    }
  }

  statusLabel(status: TruckStatus): string {
    return status === 'OnTrip' ? 'On trip' : status;
  }

  statusColor(status: TruckStatus): string {
    return status === 'Available' ? 'green' : status === 'OnTrip' ? 'blue' : 'orange';
  }

  markBroken(id: number): void {
    this.brokenPhotos.update((set) => new Set(set).add(id));
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages() && !this.loading() && !this.saving()) {
      this.currentPage.update((page) => page + 1);
      this.loadTrucks();
    }
  }

  loadTrucks(): void {
    this.loading.set(true);
    this.error.set('');
    this.truckService
        .getPage({
        page: this.currentPage(),
        pagesize: this.pageSize(),
        searchTerm: this.search(),
        status: this.statusFilter(),
        sortBy: this.sortBy(),
        sortDescending: this.sortDescending(),
      })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response: PageResult<TruckResponse>) => {
          this.trucks.set(response.items);
          this.currentPage.set(response.page);
          this.totalCount.set(response.totalCount);
          this.totalPages.set(response.totalPages);
          if (response.items.length === 0 && this.currentPage() > 1) {
            this.currentPage.update((page) => page - 1);
            this.loadTrucks();
          }
        },
        error: () => {
          this.error.set('Failed to load trucks.');
        },
      });
  }

  imageUrl(photoUrl: string): string {
    if (!photoUrl) return '';
    if (/^https?:\/\//i.test(photoUrl)) return photoUrl;
    const apiRoot = environment.apiUrl.replace(/\/api\/?$/, '');
    return `${apiRoot}/${photoUrl.replace(/^\/+/, '')}`;
  }

  private persistTruck(body: TruckRequest): Observable<TruckResponse | void> {
    const id = this.editingTruckId();
    return id === null ? this.truckService.create(body) : this.truckService.update(id, body);
  }
}
