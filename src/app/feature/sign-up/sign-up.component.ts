import { VerifyCodeComponent } from '../verify-code.component';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { strongPassword } from '../../../shared/util/password.validator';
import { ThemeService } from '../theme.service';
import { HolidayGiftsComponent } from '../holiday-gifts/holiday-gifts.component';
import { AuthVisualComponent } from '../auth-visual/auth-visual.component';
import { Component, inject } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  Validators,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonModule } from '@angular/common';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { whitespaceValidator } from '../../../shared/util/white-space.validator';
import { AuthApiService } from '../../../core/service/auth.service';
import { NzIconModule } from 'ng-zorro-antd/icon';

@Component({
  selector: 'app-sign-up',
  standalone: true,
  imports: [
    VerifyCodeComponent, CommonModule,
    AuthVisualComponent,
    HolidayGiftsComponent,
    ReactiveFormsModule,
    NzInputModule,
    NzButtonModule,
    FormsModule,
    NzFormModule,
    RouterLink,
    NzIconModule,
  ],
  templateUrl: './sign-up.component.html',
  styleUrl: './sign-up.component.scss',
})
export class SignUpComponent {
  signupError = '';
  challenge = '';
  busy = false;
  private destroy = inject(DestroyRef);
  private theme = inject(ThemeService);
  get darkTheme() { return this.theme.dark(); }
  toggleTheme() { this.theme.toggle(); }

  signupForm!: FormGroup;
  usernameFocused = false;
  emailFocused = false;
  fullnameFocused = false;
  passwordFocused = false;
  isNewPasswordVisible = true;

  constructor(
    private readonly fb: FormBuilder,
    private readonly _authSvc: AuthApiService,
    private readonly router: Router,
    private readonly _notification: NzNotificationService
  ) {}

  ngOnInit(): void {
    this.signupForm = this.fb.group({
      fullname: ['', [Validators.required, whitespaceValidator, Validators.maxLength(100)]],
      username: ['', [Validators.required, whitespaceValidator, Validators.pattern(/^[a-zA-Z0-9_.@-]{3,64}$/)]],
      email: ['', [Validators.required, whitespaceValidator, Validators.email]],
      password: ['', [Validators.required, strongPassword]],
    });
  }

  signup() {
    if (this.busy || this.signupForm.invalid) return;
    this.signupError = '';
    this.isNewPasswordVisible = true;
    this.busy = true;
    const data = {
      fullname: this.signupForm.get('fullname')?.value,
      username: this.signupForm.get('username')?.value,
      password: this.signupForm.get('password')?.value,
      email: this.signupForm.get('email')?.value,
    };
    this._authSvc.signup(data).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.busy = false)).subscribe({
      next: (resp) => {
        if (!resp.status) {
          this.signupError = resp.errorMessage === 'Cannot register these account details.'
            ? 'This username or email is already in use. Sign in or choose different details.'
            : resp.errorMessage;
          return;
        }
        if (resp.data?.challengeId) {
          this.challenge = resp.data.challengeId;
          this.signupForm.get('password')?.reset();
          return;
        }
        this._authSvc.setToken(resp.message);
        this.router.navigateByUrl('/dashboard');
        this._notification.success('Sign up success !!! Welcome', '');
      },
      error: error => {
        this.signupError = error.status === 429 ? 'Too many attempts. Please wait before trying again.'
          : error.error?.errorMessage || 'Registration is unavailable. Please try again later.';
      }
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

  onFocusUsername(): void {
    this.usernameFocused = true;
  }

  onBlurUsername(): void {
    this.usernameFocused = false;
  }

  onFocusFullname(): void {
    this.fullnameFocused = true;
  }

  onBlurFullname(): void {
    this.fullnameFocused = false;
  }

  removeLeadingWhitespace(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    inputElement.value = inputElement.value.replace(/^\s+/, '');
  }
}
