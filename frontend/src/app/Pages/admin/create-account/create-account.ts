import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { UserRole } from '../../../core/models/auth.models';
import { AccountService } from '../../../core/services/account.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-create-account',
  styleUrl: './create-account.css',
  templateUrl: './create-account.html',
})
export class CreateAccount {
  private readonly toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private accountService = inject(AccountService);

  readonly roles: UserRole[] = ['Admin', 'Dispatcher', 'Driver'];

  loading = signal(false);

  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
    phoneNumber: ['', [Validators.required, Validators.maxLength(30)]],
    role: ['Dispatcher' as UserRole, Validators.required],
    temporaryPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    this.accountService
      .createAccount(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (account) => {
          this.toast.success(`Account created for ${account.fullName} (${account.email}).`);
          this.form.reset({ role: 'Dispatcher' });
        },
        error: (err) => {
          console.log(err);
          this.toast.error(
            err.status === 409
              ? 'This email is already registered.'
              : 'Could not create the account. Check the data and try again.',
          );
        },
      });
  }
}
