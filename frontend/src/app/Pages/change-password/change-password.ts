import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AccountService } from '../../core/services/account.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-change-password',
  styleUrl: './change-password.css',
  templateUrl: './change-password.html',
})
export class ChangePassword {
  private readonly toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private accountService = inject(AccountService);
  private auth = inject(AuthService);
  private router = inject(Router);

  loading = signal(false);
  showCurrent = signal(false);
  showNew = signal(false);
  // shown inside the panel, like the login page
  formError = signal('');

  form = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  // live checklist under the new password
  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  longEnough = computed(() => (this.values().newPassword ?? '').length >= 8);
  different = computed(() => {
    const { currentPassword, newPassword } = this.values();
    return !!newPassword && newPassword !== currentPassword;
  });

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword } = this.form.getRawValue();
    if (currentPassword === newPassword) {
      this.formError.set('The new password must be different from the current password.');
      return;
    }

    this.loading.set(true);
    this.formError.set('');

    this.accountService
      .changePassword({ currentPassword, newPassword })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          // the old session is no longer valid so we sign in again with the new password
          this.auth.logout();
          this.toast.success('Password changed. Log in with your new password.');
          this.router.navigateByUrl('/login');
        },
        error: (err) => {
          this.formError.set(
            err.status === 400
              ? 'Check your current password and try again.'
              : 'Could not change the password. Please try again.',
          );
        },
      });
  }
}
