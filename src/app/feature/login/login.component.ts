import { VerifyCodeComponent } from '../verify-code.component';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { ThemeService } from '../theme.service';
import { HolidayGiftsComponent } from '../holiday-gifts/holiday-gifts.component';
import { AuthVisualComponent } from '../auth-visual/auth-visual.component';
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AuthApiService } from '../../../core/service/auth.service';
import { whitespaceValidator } from '../../../shared/util/white-space.validator';
import { NzIconModule } from 'ng-zorro-antd/icon';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    VerifyCodeComponent, CommonModule,
    AuthVisualComponent,
    HolidayGiftsComponent,
    ReactiveFormsModule,
    RouterLink,
    NzIconModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  challenge = '';
  busy = false;
  private destroy = inject(DestroyRef);
  private theme = inject(ThemeService);
  get darkTheme() { return this.theme.dark(); }
  toggleTheme() { this.theme.toggle(); }

  loginForm!: FormGroup;
  isNewPasswordVisible = true;
  emailFocused = false;
  passwordFocused = false;

  constructor(
    private readonly fb: FormBuilder,
    private readonly _authSvc: AuthApiService,
    private readonly router: Router,
    private readonly _notification: NzNotificationService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, whitespaceValidator]],
      password: ['', [Validators.required]],
    });
  }

  login() {
    if (this.busy || this.loginForm.invalid) return;
    this.busy = true;
    const data = {
      username: this.loginForm.get('username')?.value,
      password: this.loginForm.get('password')?.value,
    };
    this._authSvc.login(data).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.busy = false)).subscribe({
      next: (resp) => {
        if(resp.status) {
          if (resp.data?.challengeId) {
            this.challenge = resp.data.challengeId;
            this.loginForm.get('password')?.reset();
            return;
          }
          this._authSvc.setToken(resp.message);
          this.router.navigateByUrl('/dashboard');
          this._notification.success('Sign in success !!! Welcome', '');
        }
      },
      error: () => { /* The interceptor displays the error message. */ }
    })
  }

  onFocusEmail(): void {
    this.emailFocused = true;
  }

  onBlurEmail(): void {
    this.emailFocused = false;
  }

  onFocusPassword(): void {
    this.passwordFocused = true;
  }

  onBlurPassword(): void {
    this.passwordFocused = false;
  }
}
