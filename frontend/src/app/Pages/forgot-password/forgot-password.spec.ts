import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  let component: ForgotPassword;
  let fixture: ComponentFixture<ForgotPassword>;
  const auth = { forgotPassword: vi.fn() };

  beforeEach(async () => {
    auth.forgotPassword.mockReset();
    await TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPassword);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('does not send an email that is not valid', () => {
    component.form.setValue({ email: 'abc' });
    component.submit();

    expect(component.emailError()).toBe('Email is not valid.');
    expect(auth.forgotPassword).not.toHaveBeenCalled();
  });

  it('shows the message of the API after sending', async () => {
    auth.forgotPassword.mockReturnValue(of({ message: 'If this email is registered...' }));
    component.form.setValue({ email: 'driver@example.com' });
    component.submit();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain(
      'If this email is registered...',
    );
  });
});
