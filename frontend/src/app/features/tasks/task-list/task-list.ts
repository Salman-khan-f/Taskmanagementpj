import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ProjectService } from '../../../core/project.service';
import { TaskFilters, TaskService } from '../../../core/task.service';
import { Project } from '../../../models/project.model';
import { Task, TaskPriority, TaskStatus } from '../../../models/task.model';

export type TaskViewMode = 'list' | 'table' | 'board' | 'calendar' | 'gantt';

export interface ViewModeOption {
  id: TaskViewMode;
  label: string;
  icon: string;
}

export interface CalendarDay {
  date: Date;
  inMonth: boolean;
  isToday: boolean;
  key: string;
}

export interface GanttBar {
  task: Task;
  left: number;
  width: number;
  label: string;
}

const VIEW_STORAGE_KEY = 'task_list_view_mode';

@Component({
  selector: 'app-task-list',
  imports: [RouterLink, FormsModule, NgTemplateOutlet],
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
  readonly viewMode = signal<TaskViewMode>(this.loadStoredView());
  readonly calendarMonth = signal(this.startOfMonth(new Date()));

  readonly viewModes: ViewModeOption[] = [
    { id: 'list', label: 'List', icon: '☰' },
    { id: 'table', label: 'Table', icon: '▦' },
    { id: 'board', label: 'Board', icon: '▣' },
    { id: 'calendar', label: 'Calendar', icon: '◷' },
    { id: 'gantt', label: 'Gantt', icon: '▬' },
  ];

  readonly boardColumns: { status: TaskStatus; title: string }[] = [
    { status: 'todo', title: 'To Do' },
    { status: 'in_progress', title: 'In Progress' },
    { status: 'done', title: 'Done' },
  ];

  readonly weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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

  setViewMode(mode: TaskViewMode): void {
    this.viewMode.set(mode);
    localStorage.setItem(VIEW_STORAGE_KEY, mode);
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

  deleteTask(task: Task, event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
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

  tasksByStatus(status: TaskStatus): Task[] {
    return this.tasks().filter((t) => t.status === status);
  }

  calendarTitle(): string {
    const d = this.calendarMonth();
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  calendarDays(): CalendarDay[] {
    const month = this.calendarMonth();
    const year = month.getFullYear();
    const mon = month.getMonth();
    const first = new Date(year, mon, 1);
    const start = new Date(first);
    start.setDate(start.getDate() - start.getDay());
    const today = this.dateKey(new Date());
    const days: CalendarDay[] = [];

    for (let i = 0; i < 42; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      days.push({
        date,
        inMonth: date.getMonth() === mon,
        isToday: this.dateKey(date) === today,
        key: this.dateKey(date),
      });
    }
    return days;
  }

  tasksForDay(day: CalendarDay): Task[] {
    return this.tasks().filter((t) => t.due_date && t.due_date === day.key);
  }

  tasksWithoutDueDate(): Task[] {
    return this.tasks().filter((t) => !t.due_date);
  }

  prevMonth(): void {
    const d = new Date(this.calendarMonth());
    d.setMonth(d.getMonth() - 1);
    this.calendarMonth.set(this.startOfMonth(d));
  }

  nextMonth(): void {
    const d = new Date(this.calendarMonth());
    d.setMonth(d.getMonth() + 1);
    this.calendarMonth.set(this.startOfMonth(d));
  }

  goToToday(): void {
    this.calendarMonth.set(this.startOfMonth(new Date()));
  }

  ganttBars(): GanttBar[] {
    const tasks = this.tasks().filter((t) => t.due_date || t.created_at);
    if (tasks.length === 0) return [];

    const range = this.ganttRange(tasks);
    const span = range.end.getTime() - range.start.getTime() || 1;

    return tasks.map((task) => {
      const start = this.ganttStart(task, range.start);
      const end = this.ganttEnd(task, range.end);
      const left = ((start.getTime() - range.start.getTime()) / span) * 100;
      const width = Math.max(((end.getTime() - start.getTime()) / span) * 100, 2);
      return {
        task,
        left: Math.min(Math.max(left, 0), 98),
        width: Math.min(width, 100 - left),
        label: `${this.formatDate(task.due_date)}`,
      };
    });
  }

  ganttRangeLabels(): string[] {
    const tasks = this.tasks();
    if (tasks.length === 0) {
      const now = new Date();
      return [this.shortDate(now)];
    }
    const range = this.ganttRange(tasks);
    const labels: string[] = [];
    const steps = 5;
    const span = range.end.getTime() - range.start.getTime();
    for (let i = 0; i <= steps; i++) {
      const t = new Date(range.start.getTime() + (span * i) / steps);
      labels.push(this.shortDate(t));
    }
    return labels;
  }

  isWideView(): boolean {
    const mode = this.viewMode();
    return mode === 'table' || mode === 'gantt' || mode === 'board' || mode === 'calendar';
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

  private loadStoredView(): TaskViewMode {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY) as TaskViewMode | null;
    if (stored && this.viewModes.some((v) => v.id === stored)) {
      return stored;
    }
    return 'list';
  }

  private startOfMonth(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }

  private dateKey(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private shortDate(d: Date): string {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  private parseDateOnly(value: string): Date {
    return new Date(value.includes('T') ? value : `${value}T00:00:00`);
  }

  private ganttRange(tasks: Task[]): { start: Date; end: Date } {
    let start = new Date();
    let end = new Date();
    let initialized = false;

    for (const task of tasks) {
      const taskStart = this.parseDateOnly(task.created_at.split('T')[0]);
      const taskEnd = task.due_date
        ? this.parseDateOnly(task.due_date)
        : taskStart;
      if (!initialized) {
        start = new Date(taskStart);
        end = new Date(taskEnd);
        initialized = true;
      } else {
        if (taskStart < start) start = new Date(taskStart);
        if (taskEnd > end) end = new Date(taskEnd);
      }
    }

    start.setDate(start.getDate() - 2);
    end.setDate(end.getDate() + 7);
    if (end <= start) {
      end = new Date(start);
      end.setDate(end.getDate() + 14);
    }
    return { start, end };
  }

  private ganttStart(task: Task, rangeStart: Date): Date {
    const created = this.parseDateOnly(task.created_at.split('T')[0]);
    return created < rangeStart ? rangeStart : created;
  }

  private ganttEnd(task: Task, rangeEnd: Date): Date {
    if (task.due_date) {
      const due = this.parseDateOnly(task.due_date);
      return due > rangeEnd ? rangeEnd : due;
    }
    const created = this.parseDateOnly(task.created_at.split('T')[0]);
    const end = new Date(created);
    end.setDate(end.getDate() + 1);
    return end;
  }
}
