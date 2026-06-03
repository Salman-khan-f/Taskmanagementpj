import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { environment } from '../../environments/environment';

interface TokenResponse {
  access: string;
  refresh: string;
}

interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly accessKey = 'access_token';
  private readonly refreshKey = 'refresh_token';

  readonly isLoggedIn = signal(this.hasToken());

  login(username: string, password: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${environment.apiUrl}/auth/token/`, { username, password })
      .pipe(tap((tokens) => this.storeTokens(tokens)));
  }

  register(payload: RegisterPayload): Observable<unknown> {
    return this.http.post(`${environment.apiUrl}/auth/register/`, payload);
  }

  logout(): void {
    localStorage.removeItem(this.accessKey);
    localStorage.removeItem(this.refreshKey);
    this.isLoggedIn.set(false);
    this.router.navigate(['/login']);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.accessKey);
  }

  private storeTokens(tokens: TokenResponse): void {
    localStorage.setItem(this.accessKey, tokens.access);
    localStorage.setItem(this.refreshKey, tokens.refresh);
    this.isLoggedIn.set(true);
  }

  private hasToken(): boolean {
    return !!localStorage.getItem(this.accessKey);
  }
}
