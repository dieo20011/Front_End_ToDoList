import { Router } from '@angular/router';
import { TokenDecodeService } from './token.service';
import type { ChallengeDto, LoginDto, RegistrationDto, PasswordChangeDto } from '../models/api/auth.dto';
import { SHOW_API_ERROR_MESSAGE } from '../interceptor/http-context';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/api/api.model';
import { UserInfoRespone } from '../models/api/user.model';

@Injectable({providedIn: 'root'})
export class AuthApiService {
  private readonly _base = environment.API_DOMAIN;

  private timer?: number;

  constructor(private readonly httpClient: HttpClient, private router: Router, private tokens: TokenDecodeService) {
    this.schedule();
    window.addEventListener('storage', event => {
      if (event.key === 'authToken' || event.key === null) window.location.reload();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.getToken() && this.router.url.startsWith('/dashboard')) this.logout();
    });
  }

  private schedule() {
    window.clearTimeout(this.timer);
    const token = this.getToken();
    if (!token) return;
    const expiration = this.tokens.decodeToken(token)!.exp * 1000;
    this.timer = window.setTimeout(() => {
      if (token === localStorage.getItem('authToken')) this.logout();
    }, Math.min(expiration - Date.now(), 2147483647));
  }

  verify(challengeId: string, code: string) {
    return this.httpClient.post<ApiResponse<null>>(this._base + '/api/auth/verify', {challengeId, code});
  }

  public signup(data: RegistrationDto) {
    return this.httpClient.post<ApiResponse<ChallengeDto | null>>(this._base + '/api/auth/register', data, {
      context: new HttpContext().set(SHOW_API_ERROR_MESSAGE, false)
    });
  }

  public login(data: LoginDto) {
    return this.httpClient.post<ApiResponse<ChallengeDto | null>>(this._base + '/api/auth/login', data);
  }

  public updateUserInfoWithAvatar(id: string, formData: FormData) {
      return this.httpClient.put<ApiResponse<never>>(this._base + '/api/auth/update-info-with-image/' + id, formData);
  }

  public updatePassword(id: string, data: PasswordChangeDto) {
    return this.httpClient.put<ApiResponse<never>>(this._base + '/api/auth/' + id + '/change-password', data);
}

  public getMe(id: string) {
    return this.httpClient.get<ApiResponse<UserInfoRespone>>(this._base + '/api/auth/user/' + id);
  }

  public setToken(token: string): void {
    localStorage.setItem('authToken', token);
    this.schedule();
  }

  public getToken(): string | null {
    const token = localStorage.getItem('authToken');
    if (token) {
      const claims = this.tokens.decodeToken(token);
      if (!claims?.nameid || !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now()) {
        this.logout();
        return null;
      }
    }
    return token;
  }

  public logout(): void {
    window.clearTimeout(this.timer);
    localStorage.removeItem('authToken');
    if (this.router.url.startsWith('/dashboard')) this.router.navigateByUrl('/login', {replaceUrl:true});
  }
}
