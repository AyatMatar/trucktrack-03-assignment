import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { debounceTime, finalize, Observable, Subject  } from 'rxjs';
import { CustomerService } from '../../../core/services/customer.service';
import { CustomerResponse } from '../../../core/models/customer.models';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { pageList } from '../../../shared/paging';

@Component({
  imports: [ReactiveFormsModule, RouterLink,FormsModule],
  selector: 'app-customers',
  styleUrls: [
    '../../../shared/styles/admin-page.css',
    '../../../shared/styles/admin-dialog.css',
    './customers.css',
  ],
  templateUrl: './customers.html',
})
export class Customers implements OnInit {
   private readonly toast = inject(ToastService);
   private readonly confirmService = inject(ConfirmService);
   private readonly customerService = inject(CustomerService);

   private readonly fb = inject(FormBuilder);
   private readonly formDialog = viewChild<ElementRef<HTMLDialogElement>>('formDialog');

showForm = signal(false);
editingCustomerId = signal<number | null>(null);

readonly form = this.fb.nonNullable.group({
 name: ['', [Validators.required, Validators.maxLength(150), Validators.pattern(/\S/)]],
  email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
 phone: ['', [Validators.required, Validators.maxLength(25), Validators.pattern(/\S/)]],
  isActive: [true],
});

  customers = signal<CustomerResponse[]>([]);
  currentPage = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);
  totalPages = signal(0);
  loading = signal(false);
  error = signal('');
saving = signal(false);
  readonly formError = signal('');

  readonly columns = [
    { key: 'name', label: 'Customer' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'isactive', label: 'Status' },
  ];

  readonly pages = computed(() => pageList(this.currentPage(), this.totalPages()));
  readonly from = computed(() =>
    this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  readonly to = computed(() => Math.min(this.currentPage() * this.pageSize(), this.totalCount()));

  readonly search = signal('');
  readonly sortBy = signal('name');
  readonly sortDescending = signal(false);
  private readonly search$ = new Subject<void>();
    constructor() {
    this.search$
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadCustomers();
      });
  }

  onSearch(v: string): void {
    this.search.set(v);
    this.search$.next();
  }

  sort(col: string): void {
    this.sortDescending.set(this.sortBy() === col ? !this.sortDescending() : false);
    this.sortBy.set(col);
    this.currentPage.set(1);
    this.loadCustomers();
  }

openCreateForm(): void {
  this.editingCustomerId.set(null);
  this.form.reset();
  this.formError.set('');
  this.showForm.set(true);
  this.formDialog()?.nativeElement.showModal();
}

cancelForm(): void {
  this.showForm.set(false);
  this.editingCustomerId.set(null);
  this.formError.set('');
  this.form.reset();
  const dialog = this.formDialog()?.nativeElement;
  if (dialog?.open) dialog.close();
}

  // A click on the dark backdrop closes the popup.
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.formDialog()?.nativeElement) this.cancelForm();
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  goTo(page: number): void {
    if (page !== this.currentPage() && !this.loading() && !this.saving()) {
      this.currentPage.set(page);
      this.loadCustomers();
    }
  }
editCustomer(customer: CustomerResponse): void {
  this.editingCustomerId.set(customer.id);

  this.form.reset({
  name: customer.name,
  email: customer.email,
  phone: customer.phone,
  isActive: customer.isActive,
});
  this.formError.set('');
  this.showForm.set(true);
  this.formDialog()?.nativeElement.showModal();
}
saveCustomer(): void {
  if (this.form.invalid || this.saving()) {
    this.form.markAllAsTouched();
    return;
  }

  this.saving.set(true);
  const values = this.form.getRawValue();

const body = {
  name: values.name.trim(),
  email: values.email.trim(),
  phone: values.phone.trim(),
  isActive: values.isActive,
};

const id = this.editingCustomerId();

const request: Observable<CustomerResponse | void> = id === null
  ? this.customerService.create(body)
  : this.customerService.update(id, body);
  request
    .pipe(finalize(() => this.saving.set(false)))
    .subscribe({
      next: () => {
        this.toast.success(id === null ? 'Customer created.' : 'Customer updated.');
       this.cancelForm();
        this.loadCustomers();
      },
      error: () => {
        // Shown inside the popup, a toast would sit behind it.
        this.formError.set(
          id === null ? 'Failed to create customer.' : 'Failed to update customer.',
        );
      },
    });
}
async deactivateCustomer(customer: CustomerResponse): Promise<void> {
  if (this.saving()) return;

  if (!(await this.confirmService.ask({ title: 'Deactivate customer', message: `Deactivate ${customer.name}? It can no longer be chosen for new trips.`, confirmText: 'Deactivate' }))) return;

  this.saving.set(true);

  this.customerService
    .deactivate(customer.id)
    .pipe(finalize(() => this.saving.set(false)))
    .subscribe({
      next: () => {
        this.toast.success(`${customer.name} deactivated.`);
        this.cancelForm();
        this.loadCustomers();
      },
      error: () => {
        this.toast.error('Failed to deactivate customer.');
      },
    });
}
async deleteCustomer(customer: CustomerResponse): Promise<void> {
  if (this.saving()) return;

  if (!(await this.confirmService.ask({ title: 'Delete customer', message: `Delete ${customer.name}? This cannot be undone.`, confirmText: 'Delete' }))) return;

  this.saving.set(true);

  this.customerService
    .delete(customer.id)
    .pipe(finalize(() => this.saving.set(false)))
    .subscribe({
      next: () => {
        this.toast.success(`${customer.name} deleted.`);
        this.cancelForm();
        this.loadCustomers();
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 409) {
          this.toast.error(
            'This customer has trips and cannot be deleted. Deactivate it instead.'
          );
        } else {
          this.toast.error('Failed to delete customer.');
        }
      },
    });
}
previousPage(): void {
  if (this.currentPage() > 1 && !this.loading() && !this.saving()) {
    this.currentPage.update(page => page - 1);
    this.loadCustomers();
  }
}

nextPage(): void {
  if (this.currentPage() < this.totalPages() && !this.loading() && !this.saving()) {
    this.currentPage.update(page => page + 1);
    this.loadCustomers();
  }
}
  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.error.set('');

    this.customerService
       .getPage({
        page: this.currentPage(),
        pagesize: this.pageSize(),
        searchTerm: this.search(),
        sortBy: this.sortBy(),
        sortDescending: this.sortDescending(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.customers.set(response.items);
          this.currentPage.set(response.page);
          this.totalCount.set(response.totalCount);
          this.totalPages.set(response.totalPages);
          if (response.items.length === 0 && this.currentPage() > 1) {
  this.currentPage.update(page => page - 1);
  this.loadCustomers();
}
        },
        error: () => {
          this.error.set('Failed to load customers.');
        },
      });
  }
}