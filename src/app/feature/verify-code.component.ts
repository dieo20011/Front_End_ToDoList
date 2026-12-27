import { Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { AuthApiService } from '../../core/service/auth.service';

@Component({
  selector: 'app-verify-code',
  imports: [FormsModule],
  styleUrl: './_auth-shared.scss',
  template: `
    <h1>Check your email</h1>
    <p>Enter the six-digit code sent to your account email. It expires in 5 minutes.</p>
    <form (ngSubmit)="verify()">
      <div class="field">
        <label for="otp">Verification code</label>
        <input id="otp" name="otp" [(ngModel)]="code" inputmode="numeric"
          autocomplete="one-time-code" maxlength="6" placeholder="000000">
      </div>
      <button class="submit-button" [disabled]="busy || code.length !== 6">Verify</button>
      <p class="switch-link"><button type="button" [disabled]="busy" (click)="back.emit()">Go back to request another code</button></p>
    </form>
  `
})
export class VerifyCodeComponent {
  readonly challenge = input.required<string>();
  readonly back = output<void>();
  private auth = inject(AuthApiService);
  private router = inject(Router);
  private destroy = inject(DestroyRef);
  code = '';
  busy = false;

  verify() {
    if (this.busy || !/^[0-9]{6}$/.test(this.code)) return;
    this.busy = true;
    this.auth.verify(this.challenge(), this.code).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.busy = false)
    ).subscribe({
      next: result => {
        if (result.status) {
          this.auth.setToken(result.message);
          this.router.navigateByUrl('/dashboard', {replaceUrl:true});
        } else this.code = '';
      },
      error: () => this.code = ''
    });
  }
}
