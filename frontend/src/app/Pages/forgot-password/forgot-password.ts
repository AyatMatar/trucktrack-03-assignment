import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrls: ['../change-password/change-password.css', '../register/register.css'],
})
export class ForgotPassword {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly loading = signal(false);
  readonly formError = signal('');
  readonly sentMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)]],
  });

  emailError(): string {
    const email = this.form.controls.email;
    if (!email.touched) return '';
    if (email.hasError('required')) return 'Email is required.';
    return email.invalid ? 'Email is not valid.' : '';
  }

  submit(): void {
    if (this.loading()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading.set(true);
    this.formError.set('');

    this.auth
      .forgotPassword(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        // the same message whether the email is registered or not
        next: (res) => this.sentMessage.set(res.message),
        error: (err: HttpErrorResponse) =>
          this.formError.set(
            err.status === 0
              ? 'Cannot reach the server. Please try again later.'
              : 'Something went wrong. Please try again.',
          ),
      });
  }
}
