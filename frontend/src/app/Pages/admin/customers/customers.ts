import { Component , OnInit, inject, signal } from '@angular/core';
import { finalize, Observable  } from 'rxjs';
import { CustomerService } from '../../../core/services/customer.service';
import { CustomerResponse } from '../../../core/models/customer.models';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-customers',
  styleUrl: './customers.css',
  templateUrl: './customers.html',
})
export class Customers implements OnInit {
   private readonly customerService = inject(CustomerService);

   private readonly fb = inject(FormBuilder);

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
formError = signal('');
actionError = signal('');

openCreateForm(): void {
  this.editingCustomerId.set(null);
  this.form.reset();
  this.formError.set('');
  this.actionError.set('');
  this.showForm.set(true);
}

cancelForm(): void {
  this.showForm.set(false);
  this.editingCustomerId.set(null);
  this.form.reset();
  this.formError.set('');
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
  this.actionError.set('');
  this.showForm.set(true);
}
saveCustomer(): void {
  if (this.form.invalid || this.saving()) {
    this.form.markAllAsTouched();
    return;
  }

  this.saving.set(true);
  this.formError.set('');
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
       this.cancelForm();
        this.loadCustomers();
      },
      error: () => {
       this.formError.set(
  id === null
    ? 'Failed to create customer.'
    : 'Failed to update customer.'
);
      },
    });
}
deactivateCustomer(customer: CustomerResponse): void {
  if (this.saving()) return;

  if (!confirm(`Deactivate ${customer.name}?`)) return;

  this.saving.set(true);
  this.actionError.set('');

  this.customerService
    .deactivate(customer.id)
    .pipe(finalize(() => this.saving.set(false)))
    .subscribe({
      next: () => {
        this.cancelForm();
        this.loadCustomers();
      },
      error: () => {
        this.actionError.set('Failed to deactivate customer.');
      },
    });
}
deleteCustomer(customer: CustomerResponse): void {
  if (this.saving()) return;

  if (!confirm(`Delete ${customer.name}?`)) return;

  this.saving.set(true);
  this.actionError.set('');

  this.customerService
    .delete(customer.id)
    .pipe(finalize(() => this.saving.set(false)))
    .subscribe({
      next: () => {
        this.cancelForm();
        this.loadCustomers();
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 409) {
          this.actionError.set(
            'This customer has trips and cannot be deleted. Deactivate it instead.'
          );
        } else {
          this.actionError.set('Failed to delete customer.');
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
      .getAll(this.currentPage(), this.pageSize())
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