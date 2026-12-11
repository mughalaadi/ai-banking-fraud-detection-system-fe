import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, tap, throwError } from 'rxjs';

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresAt: string;
  user: { username: string; role: string };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenKey = 'sentinel.access-token';
  private readonly expiryKey = 'sentinel.token-expires-at';

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { username, password }).pipe(
      tap(response => {
        sessionStorage.setItem(this.tokenKey, response.accessToken);
        sessionStorage.setItem(this.expiryKey, String(Date.parse(response.expiresAt)));
      }),
      catchError((error: unknown) => throwError(() => this.toLoginError(error)))
    );
  }

  isAuthenticated(): boolean {
    const token = sessionStorage.getItem(this.tokenKey);
    const expiresAt = Number(sessionStorage.getItem(this.expiryKey));
    if (!token || !Number.isFinite(expiresAt) || Date.now() >= expiresAt) {
      this.logout();
      return false;
    }
    return true;
  }

  get accessToken(): string | null {
    return this.isAuthenticated() ? sessionStorage.getItem(this.tokenKey) : null;
  }

  logout(): void {
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.expiryKey);
  }

  private toLoginError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) return new Error('That username or password is incorrect.');
      if (error.status === 0) return new Error('Could not reach the login API. Start the Spring Boot server and try again.');
      return new Error(error.error?.message ?? 'Sign in failed. Please try again.');
    }
    return new Error('Sign in failed. Please try again.');
  }
}
