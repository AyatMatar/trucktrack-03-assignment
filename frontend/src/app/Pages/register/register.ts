import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { passwordsMatch } from '../../shared/validators/passwords-match';

type FieldName = 'fullName' | 'email' | 'password' | 'confirmPassword';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  // same look as the change password page
  styleUrls: ['../change-password/change-password.css', './register.css'],
})
export class Register {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirm = signal(false);
  // an error that does not belong to one field, like "server is down"
  readonly formError = signal('');

  // the same rules as the backend
  readonly form = this.fb.nonNullable.group(
    {
      // \S means at least one character that is not a space
      fullName: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
      email: [
        '',
        [
          Validators.required,
          Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
          Validators.maxLength(256),
        ],
      ],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  // the message under a field, empty while the user has not visited the field yet
  errorOf(name: FieldName): string {
    const field = this.form.controls[name];
    if (!field.touched) return '';
    if (field.hasError('server')) return field.getError('server');

    switch (name) {
      case 'fullName':
        if (field.hasError('maxlength')) return 'Full name cannot exceed 150 characters.';
        return field.invalid ? 'Full name is required.' : '';
      case 'email':
        if (field.hasError('required')) return 'Email is required.';
        if (field.hasError('maxlength')) return 'Email cannot exceed 256 characters.';
        return field.invalid ? 'Email is not valid.' : '';
      case 'password':
        if (field.hasError('required')) return 'Password is required.';
        return field.invalid ? 'Password must be at least 8 characters.' : '';
      case 'confirmPassword':
        if (field.hasError('required')) return 'Confirm your password.';
        return this.form.hasError('passwordsMismatch') ? 'Passwords do not match.' : '';
    }
  }

  submit(): void {
    if (this.loading()) return; // do not send twice

    this.form.markAllAsTouched(); // from now on every field can show its error
    if (this.form.invalid) return;

    this.loading.set(true);
    this.formError.set('');

    this.auth
      .register(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false))) // runs after success and after failure
      .subscribe({
        next: () => {
          this.toast.success('Account created. You can sign in now.');
          this.router.navigateByUrl('/login');
        },
        
        error: (err: HttpErrorResponse) => this.showServerError(err),
      });
  }

  private showServerError(err: HttpErrorResponse): void {
    if (err.status === 409) {
      // the email is already used, show it under the email field
      this.form.controls.email.setErrors({ server: err.error?.detail });
    } else if (err.status === 400) {
      this.formError.set('Please check your details and try again.');
    } else if (err.status === 0) {
      this.formError.set('Cannot reach the server. Please try again later.');
    } else {
      this.formError.set('Something went wrong. Please try again.');
    }
  }
}
