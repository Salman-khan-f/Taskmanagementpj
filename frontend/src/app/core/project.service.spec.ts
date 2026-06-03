import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../environments/environment';
import { ProjectService } from './project.service';

describe('ProjectService', () => {
  let service: ProjectService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProjectService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('list fetches projects', () => {
    service.list().subscribe((res) => expect(res.results.length).toBe(1));

    const req = httpMock.expectOne(`${environment.apiUrl}/projects/`);
    req.flush({
      count: 1,
      next: null,
      previous: null,
      results: [{ id: 1, name: 'Work', created_at: '2026-01-01T00:00:00Z' }],
    });
  });

  it('create posts project name', () => {
    service.create('Personal').subscribe((p) => expect(p.name).toBe('Personal'));

    const req = httpMock.expectOne(`${environment.apiUrl}/projects/`);
    expect(req.request.body).toEqual({ name: 'Personal' });
    req.flush({ id: 2, name: 'Personal', created_at: '2026-01-01T00:00:00Z' });
  });
});
