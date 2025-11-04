import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection, inject } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { HttpErrorResponse, HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ReplaySubject, catchError, switchMap, throwError, tap } from 'rxjs';

import { routes } from './app.routes';
import { AuthService } from './services/auth.service';

const shouldBypassAuth = (url: string) =>
  url.includes('/api/auth/login/') || url.includes('/api/auth/refresh/');

let refreshInProgress = false;
let refreshSubject = new ReplaySubject<string>(1);

const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const originalRequest = req;
  const token = authService.getAccessToken();
  const bypass = shouldBypassAuth(req.url);
  const authRequest = !bypass && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !bypass) {
        const refreshToken = authService.getRefreshToken();

        if (!refreshToken) {
          authService.logout();
          return throwError(() => error);
        }

        if (!refreshInProgress) {
          refreshInProgress = true;
          refreshSubject = new ReplaySubject<string>(1);

          return authService.refresh().pipe(
            tap((newToken) => {
              refreshInProgress = false;
              refreshSubject.next(newToken);
              refreshSubject.complete();
            }),
            switchMap((newToken) => {
              const retriedRequest = originalRequest.clone({
                setHeaders: { Authorization: `Bearer ${newToken}` }
              });
              return next(retriedRequest);
            }),
            catchError((refreshError) => {
              refreshInProgress = false;
              refreshSubject.error(refreshError);
              authService.logout();
              return throwError(() => refreshError);
            })
          );
        }

        return refreshSubject.pipe(
          switchMap((newToken) => {
            const retriedRequest = originalRequest.clone({
              setHeaders: { Authorization: `Bearer ${newToken}` }
            });
            return next(retriedRequest);
          })
        );
      }

      return throwError(() => error);
    })
  );
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withHashLocation()),
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
};
