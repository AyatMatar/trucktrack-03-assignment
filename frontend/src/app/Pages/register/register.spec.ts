import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  const auth = { register: vi.fn() };

  const validForm = {
    fullName: 'Test Driver',
    email: 'driver@example.com',
    password: 'TestPass123',
    confirmPassword: 'TestPass123',
  };

  beforeEach(async () => {
    auth.register.mockReset();
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the required errors and does not call the API when the form is empty', () => {
    component.submit();

    expect(component.errorOf('fullName')).toBe('Full name is required.');
    expect(component.errorOf('email')).toBe('Email is required.');
    expect(component.errorOf('password')).toBe('Password is required.');
    expect(component.errorOf('confirmPassword')).toBe('Confirm your password.');
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('checks the email format, the password length and that the passwords match', () => {
    component.form.setValue({
      ...validForm,
      email: 'abc@x',
      password: 'short',
      confirmPassword: 'other',
    });
    component.submit();

    expect(component.errorOf('email')).toBe('Email is not valid.');
    expect(component.errorOf('password')).toBe('Password must be at least 8 characters.');
    expect(component.errorOf('confirmPassword')).toBe('Passwords do not match.');
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('goes to login after a successful register', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    auth.register.mockReturnValue(of({}));
    component.form.setValue(validForm);
    component.submit();

    expect(auth.register).toHaveBeenCalledWith(validForm);
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('shows the duplicate email message under the email field', () => {
    const detail = 'An account with this email already exists.';
    auth.register.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { detail } })),
    );
    component.form.setValue(validForm);
    component.submit();

    expect(component.errorOf('email')).toBe(detail);
    expect(component.loading()).toBe(false);
  });
});
