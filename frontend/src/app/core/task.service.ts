import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { PaginatedResponse, Task, TaskPayload } from '../models/task.model';

export interface TaskFilters {
  status?: string;
  priority?: string;
  project?: number;
  search?: string;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tasks`;

  list(filters: TaskFilters = {}): Observable<PaginatedResponse<Task>> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.priority) params = params.set('priority', filters.priority);
    if (filters.project) params = params.set('project', filters.project);
    if (filters.search) params = params.set('search', filters.search);
    return this.http.get<PaginatedResponse<Task>>(`${this.baseUrl}/`, { params });
  }

  get(id: number): Observable<Task> {
    return this.http.get<Task>(`${this.baseUrl}/${id}/`);
  }

  create(payload: TaskPayload): Observable<Task> {
    return this.http.post<Task>(`${this.baseUrl}/`, payload);
  }

  update(id: number, payload: Partial<TaskPayload>): Observable<Task> {
    return this.http.patch<Task>(`${this.baseUrl}/${id}/`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/`);
  }
}
