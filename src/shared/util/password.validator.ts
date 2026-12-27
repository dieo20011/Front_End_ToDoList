import { ValidatorFn } from '@angular/forms';

export const strongPassword: ValidatorFn = control => {
  const value = control.value ?? '';
  return value.length >= 12 && new TextEncoder().encode(value).length <= 72 &&
    /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value)
    ? null : { passwordStrength: true };
};
