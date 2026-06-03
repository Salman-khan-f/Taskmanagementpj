import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ProjectService } from '../../../core/project.service';
import { TaskFilters, TaskService } from '../../../core/task.service';
import { Project } from '../../../models/project.model';
import { Task, TaskPriority, TaskStatus } from '../../../models/task.model';

@Component({
  selector: 'app-task-list',
  imports: [RouterLink, FormsModule],
  templateUrl: './task-list.html',
  styleUrl: './task-list.scss',
})
export class TaskListComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly projectService = inject(ProjectService);

  readonly tasks = signal<Task[]>([]);
  readonly projects = signal<Project[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  filterStatus = '';
  filterPriority = '';
  filterProject = '';
  searchQuery = '';

  newProjectName = '';
  showProjectForm = false;

  ngOnInit(): void {
    this.loadProjects();
    this.loadTasks();
  }

  loadProjects(): void {
    this.projectService.list().subscribe({
      next: (res) => this.projects.set(res.results),
      error: () => this.projects.set([]),
    });
  }

  loadTasks(): void {
    this.loading.set(true);
    this.error.set(null);
    const filters: TaskFilters = {};
    if (this.filterStatus) filters.status = this.filterStatus;
    if (this.filterPriority) filters.priority = this.filterPriority;
    if (this.filterProject) filters.project = Number(this.filterProject);
    if (this.searchQuery.trim()) filters.search = this.searchQuery.trim();

    this.taskService.list(filters).subscribe({
      next: (res) => {
        this.tasks.set(res.results);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load tasks.');
        this.loading.set(false);
      },
    });
  }

  applyFilters(): void {
    this.loadTasks();
  }

  clearFilters(): void {
    this.filterStatus = '';
    this.filterPriority = '';
    this.filterProject = '';
    this.searchQuery = '';
    this.loadTasks();
  }

  deleteTask(task: Task): void {
    if (!confirm(`Delete "${task.title}"?`)) return;
    this.taskService.delete(task.id).subscribe({
      next: () => this.loadTasks(),
      error: () => this.error.set('Failed to delete task.'),
    });
  }

  createProject(): void {
    const name = this.newProjectName.trim();
    if (!name) return;
    this.projectService.create(name).subscribe({
      next: () => {
        this.newProjectName = '';
        this.showProjectForm = false;
        this.loadProjects();
      },
      error: () => this.error.set('Failed to create project.'),
    });
  }

  statusLabel(status: TaskStatus): string {
    const labels: Record<TaskStatus, string> = {
      todo: 'To Do',
      in_progress: 'In Progress',
      done: 'Done',
    };
    return labels[status];
  }

  priorityLabel(priority: TaskPriority): string {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  }

  formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date + 'T00:00:00').toLocaleDateString();
  }
}
