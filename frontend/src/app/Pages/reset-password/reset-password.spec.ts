import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  const auth = { resetPassword: vi.fn() };
  const passwords = { password: 'NewPass123', confirmPassword: 'NewPass123' };

  // opens the page as if the link had these query params
  function open(params: Record<string, string>): ResetPassword {
    TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(params) } },
        },
      ],
    });
    return TestBed.createComponent(ResetPassword).componentInstance;
  }

  beforeEach(() => auth.resetPassword.mockReset());

  it('shows the invalid link message when there is no token', () => {
    expect(open({}).invalidLink()).toBe(true);
  });

  it('does not send passwords that do not match', () => {
    const component = open({ token: 'abc' });
    component.form.setValue({ password: 'NewPass123', confirmPassword: 'other' });
    component.submit();

    expect(component.errorOf('confirmPassword')).toBe('Passwords do not match.');
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it('sends the token with the new password, then goes to login', () => {
    const component = open({ token: 'abc' });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    auth.resetPassword.mockReturnValue(of(undefined));
    component.form.setValue(passwords);
    component.submit();

    expect(auth.resetPassword).toHaveBeenCalledWith({ token: 'abc', ...passwords });
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('shows the invalid link message when the API rejects the token', () => {
    const component = open({ token: 'abc' });
    auth.resetPassword.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400 })));
    component.form.setValue(passwords);
    component.submit();

    expect(component.invalidLink()).toBe(true);
  });
});
