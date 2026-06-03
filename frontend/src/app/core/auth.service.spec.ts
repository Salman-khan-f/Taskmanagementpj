import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { routes } from '../app.routes';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
      ],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('login stores tokens and updates isLoggedIn', () => {
    service.login('demo', 'demopass123').subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/token/`);
    expect(req.request.method).toBe('POST');
    req.flush({ access: 'access-token', refresh: 'refresh-token' });

    expect(localStorage.getItem('access_token')).toBe('access-token');
    expect(service.isLoggedIn()).toBe(true);
  });

  it('register posts user payload', () => {
    const payload = {
      username: 'newuser',
      email: 'new@example.com',
      password: 'securepass1',
    };
    service.register(payload).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/register/`);
    expect(req.request.body).toEqual(payload);
    req.flush({ id: 1, ...payload });
  });

  it('logout clears tokens', () => {
    localStorage.setItem('access_token', 'x');
    localStorage.setItem('refresh_token', 'y');
    service.isLoggedIn.set(true);

    service.logout();

    expect(localStorage.getItem('access_token')).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });
});
