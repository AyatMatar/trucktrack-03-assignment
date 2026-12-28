import { Component, inject, signal } from '@angular/core';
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

  form = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword } = this.form.getRawValue();
    if (currentPassword === newPassword) {
      this.toast.error('The new password must be different from the current password.');
      return;
    }

    this.loading.set(true);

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
          console.log(err);
          this.toast.error(
            err.status === 400
              ? 'Check your current password and try again.'
              : 'Could not change the password. Please try again.',
          );
        },
      });
  }
}
