import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ProjectService } from '../../../core/project.service';
import { TaskService } from '../../../core/task.service';
import { Project } from '../../../models/project.model';
import { TaskPriority, TaskStatus } from '../../../models/task.model';

@Component({
  selector: 'app-task-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './task-form.html',
  styleUrl: './task-form.scss',
})
export class TaskFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly taskService = inject(TaskService);
  private readonly projectService = inject(ProjectService);

  readonly projects = signal<Project[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly isEdit = signal(false);
  private taskId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    description: [''],
    status: ['todo' as TaskStatus, Validators.required],
    priority: ['medium' as TaskPriority, Validators.required],
    due_date: [''],
    project: [''],
  });

  ngOnInit(): void {
    this.projectService.list().subscribe({
      next: (res) => this.projects.set(res.results),
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam && idParam !== 'new') {
      this.isEdit.set(true);
      this.taskId = Number(idParam);
      this.loadTask(this.taskId);
    }
  }

  private loadTask(id: number): void {
    this.loading.set(true);
    this.taskService.get(id).subscribe({
      next: (task) => {
        this.form.patchValue({
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          due_date: task.due_date ?? '',
          project: task.project ? String(task.project) : '',
        });
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Task not found.');
        this.loading.set(false);
      },
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const payload = {
      title: raw.title,
      description: raw.description,
      status: raw.status,
      priority: raw.priority,
      due_date: raw.due_date || null,
      project: raw.project ? Number(raw.project) : null,
    };

    this.loading.set(true);
    this.error.set(null);

    const request =
      this.isEdit() && this.taskId
        ? this.taskService.update(this.taskId, payload)
        : this.taskService.create(payload);

    request.subscribe({
      next: (task) => {
        this.loading.set(false);
        this.router.navigate(['/tasks', task.id]);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error ? JSON.stringify(err.error) : 'Failed to save task.');
      },
    });
  }
}
