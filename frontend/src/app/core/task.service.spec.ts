import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../environments/environment';
import { TaskService } from './task.service';
import { Task } from '../models/task.model';

describe('TaskService', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;

  const mockTask: Task = {
    id: 1,
    title: 'Demo task',
    description: 'Sample',
    status: 'todo',
    priority: 'medium',
    due_date: null,
    project: 1,
    project_name: 'Work',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TaskService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('list builds query params from filters', () => {
    service
      .list({ status: 'todo', priority: 'high', project: 2, search: 'api' })
      .subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/tasks/` &&
        r.params.get('status') === 'todo' &&
        r.params.get('priority') === 'high' &&
        r.params.get('project') === '2' &&
        r.params.get('search') === 'api',
    );
    req.flush({ count: 0, next: null, previous: null, results: [] });
  });

  it('create posts task payload', () => {
    const payload = {
      title: 'New',
      description: '',
      status: 'todo' as const,
      priority: 'low' as const,
      due_date: null,
      project: null,
    };
    service.create(payload).subscribe((task) => expect(task.id).toBe(1));

    const req = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
    expect(req.request.method).toBe('POST');
    req.flush(mockTask);
  });

  it('update patches task', () => {
    service.update(1, { status: 'done' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/tasks/1/`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ ...mockTask, status: 'done' });
  });

  it('delete removes task', () => {
    service.delete(1).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/tasks/1/`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
