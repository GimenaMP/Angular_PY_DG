import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { User, LoginRequest, LoginResponse, RefreshResponse } from '../models/user.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSignal = signal<User | null>(null);
  private readonly accessKey = 'access_token';
  private readonly refreshKey = 'refresh_token';
  private readonly userKey = 'current_user';
  private readonly apiUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {
    this.loadPersistedSession();
  }

  get currentUser() {
    return this.currentUserSignal.asReadonly();
  }

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/api/auth/login/`, request).pipe(
      tap((response) => this.setSession(response)),
      catchError((error) => this.handleError(error))
    );
  }

  logout(): void {
    localStorage.removeItem(this.accessKey);
    localStorage.removeItem(this.refreshKey);
    localStorage.removeItem(this.userKey);
    this.currentUserSignal.set(null);
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken() && !!this.currentUserSignal();
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.accessKey);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.refreshKey);
  }

  refresh(): Observable<string> {
    const refresh = this.getRefreshToken();
    if (!refresh) {
      return throwError(() => new Error('No hay token de actualización disponible'));
    }

    return this.http
      .post<RefreshResponse>(`${this.apiUrl}/api/auth/refresh/`, { refresh })
      .pipe(
        tap((res) => localStorage.setItem(this.accessKey, res.access)),
        map((res) => res.access),
        catchError((error) => this.handleError(error))
      );
  }

  private setSession(response: LoginResponse): void {
    localStorage.setItem(this.accessKey, response.access);
    localStorage.setItem(this.refreshKey, response.refresh);
    localStorage.setItem(this.userKey, JSON.stringify(response.user));
    this.currentUserSignal.set(response.user);
  }

  private loadPersistedSession(): void {
    const access = localStorage.getItem(this.accessKey);
    const refresh = localStorage.getItem(this.refreshKey);
    const userStr = localStorage.getItem(this.userKey);
    if (access && refresh && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        this.currentUserSignal.set(user);
      } catch (error) {
        this.logout();
      }
    }
  }

  private handleError(error: unknown) {
    let message = 'Error de autenticación';

    if (error instanceof HttpErrorResponse) {
      if (typeof error.error === 'string') {
        message = error.error;
      } else if (error.error?.detail) {
        message = error.error.detail;
      } else if (error.status === 0) {
        message = 'No se pudo conectar con el servidor. Verifica tu backend.';
      }
    }

    return throwError(() => new Error(message));
  }
}
