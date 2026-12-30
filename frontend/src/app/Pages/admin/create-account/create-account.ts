import { Component, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { UserRole } from '../../../core/models/auth.models';
import { CreateAccountResponse } from '../../../core/models/account.models';
import { AccountService } from '../../../core/services/account.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-create-account',
  styleUrl: './create-account.css',
  templateUrl: './create-account.html',
})
export class CreateAccount {
  private readonly toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private accountService = inject(AccountService);

  readonly roles: UserRole[] = ['Admin', 'Dispatcher', 'Driver'];

  // the users page shows this form in a popup and closes it on these
  readonly created = output<CreateAccountResponse>();
  readonly cancelled = output<void>();

  loading = signal(false);
  // shown inside the popup, which sits above the page toasts
  readonly serverError = signal('');

  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
    phoneNumber: ['', [Validators.required, Validators.maxLength(30)]],
    role: ['Dispatcher' as UserRole, Validators.required],
    temporaryPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  cancel(): void {
    this.form.reset({ role: 'Dispatcher' });
    this.serverError.set('');
    this.cancelled.emit();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.serverError.set('');

    this.accountService
      .createAccount(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (account) => {
          this.toast.success(`Account created for ${account.fullName} (${account.email}).`);
          this.form.reset({ role: 'Dispatcher' });
          this.created.emit(account);
        },
        error: (err) => {
          this.serverError.set(
            err.status === 409
              ? 'This email is already registered.'
              : 'Could not create the account. Check the data and try again.',
          );
        },
      });
  }
}
