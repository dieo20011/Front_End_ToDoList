import { AuthApiService } from '../service/auth.service';
import { inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpHandlerFn,
  HttpRequest,
} from '@angular/common/http';

import { Observable, tap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { GlobalSpinnerStore } from '../../shared/global-sniper/global-sniper.store';
import { ApiResponse } from '../models/api/api.model';
import { environment } from '../../environments/environment';

import { SHOW_LOADING, SHOW_API_ERROR_MESSAGE } from './http-context';
export * from './http-context';

export const apiCallInterceptor = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const notification = inject(NzNotificationService);
  const globalSpinStore = inject(GlobalSpinnerStore);

  const showLoading = req.context.get(SHOW_LOADING);
  const showApiErrorMessage = req.context.get(SHOW_API_ERROR_MESSAGE);

  req = req.clone({
    url: !req.url.includes('http') ? environment.API_DOMAIN + req.url : req.url,
  });

  const auth = inject(AuthApiService);
  const token = req.url.startsWith(environment.API_DOMAIN + '/api/') &&
    !/\/auth\/(login|register|verify)$/.test(req.url) ? auth.getToken() : null;
  if (token) req = req.clone({setHeaders:{Authorization:'Bearer ' + token}});

  runIf(showLoading, () => globalSpinStore.start());

  return next(req).pipe(
    tap({
      next: response => {
        if (response.type === HttpEventType.Response) {
          const resp = response.body as ApiResponse<unknown>;
          if (resp && !resp.status && resp.errorMessage && showApiErrorMessage) {
            notification.error('', resp.errorMessage);
          } else if (response.body instanceof Blob) {
            const body = response.body;
            body.text().then(value => {
              if (value.includes('errorMessage')) {
                const result: ApiResponse<unknown> = JSON.parse(value);
                if (!result.status) {
                  notification.error('', result.errorMessage);
                }
              }
            });
          }
        }
      },
      finalize: () => runIf(showLoading, () => globalSpinStore.stop()),
    }),
    catchError((error: HttpErrorResponse, _: Observable<HttpEvent<unknown>>) => {
      if (error.status === 401 && token && auth.getToken() === token) {
        auth.logout();
      } else if (showApiErrorMessage) {
        const message = typeof error.error?.errorMessage === 'string'
          ? error.error.errorMessage
          : error.status === 429 ? 'Too many attempts. Please wait before trying again.'
          : error.status === 0
            ? 'Cannot reach the server. Please check your connection and try again.'
            : 'The server is temporarily unavailable. Please try again later.';
        notification.error('Request failed', message);
      }
      return throwError(() => showApiErrorMessage ? error.error : error);
    })
  );
};

function runIf(isShowMessage: boolean, func: () => void) {
  if (isShowMessage) {
    func();
  }
}
