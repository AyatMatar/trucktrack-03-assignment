import { AbstractControl, ValidationErrors } from '@angular/forms';

// checks the whole form: the password and its confirmation must be the same
export function passwordsMatch(form: AbstractControl): ValidationErrors | null {
  const password = form.get('password')?.value;
  const confirmPassword = form.get('confirmPassword')?.value;
  return password === confirmPassword ? null : { passwordsMismatch: true };
}
