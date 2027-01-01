import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { passwordsMatch } from '../../shared/validators/passwords-match';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrls: ['../change-password/change-password.css', '../register/register.css'],
})
export class ResetPassword {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  // the token from the link: /reset-password?token=...
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirm = signal(false);
  readonly formError = signal('');
  readonly invalidLink = signal(!this.token);

  // the same password rules as register
  readonly form = this.fb.nonNullable.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  errorOf(name: 'password' | 'confirmPassword'): string {
    const field = this.form.controls[name];
    if (!field.touched) return '';

    if (name === 'password') {
      if (field.hasError('required')) return 'Password is required.';
      return field.invalid ? 'Password must be at least 8 characters.' : '';
    }

    if (field.hasError('required')) return 'Confirm your password.';
    return this.form.hasError('passwordsMismatch') ? 'Passwords do not match.' : '';
  }

  submit(): void {
    if (this.loading()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading.set(true);
    this.formError.set('');

    this.auth
      .resetPassword({ token: this.token, ...this.form.getRawValue() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Password changed. Log in with your new password.');
          this.router.navigateByUrl('/login');
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 400) this.invalidLink.set(true);
          else if (err.status === 0) {
            this.formError.set('Cannot reach the server. Please try again later.');
          } else this.formError.set('Something went wrong. Please try again.');
        },
      });
  }
}
