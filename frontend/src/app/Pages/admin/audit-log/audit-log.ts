import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuditLogItem, AuditLogQuery } from '../../../core/models/audit-log.models';
import { AuditLogService } from '../../../core/services/audit-log.service';
import { UserService } from '../../../core/services/user.service';
import { UserResponse } from '../../../core/models/user.models';

@Component({
  selector: 'app-audit-log',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './audit-log.html',
  styleUrl: './audit-log.css',
})
export class AuditLog implements OnInit {
  private readonly auditLogService = inject(AuditLogService);
  private readonly userService = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly logs = signal<AuditLogItem[]>([]);
  readonly users = signal<UserResponse[]>([]);

  readonly currentPage = signal(1);
  readonly pageSize = signal(15);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly filterError = signal('');
  readonly usersError = signal('');

  readonly form = this.fb.group({
    search: this.fb.nonNullable.control(''),
    userId: this.fb.control<number | null>(null),
    action: this.fb.nonNullable.control(''),
    from: this.fb.nonNullable.control(''),
    to: this.fb.nonNullable.control(''),
  });

  private appliedFilters = this.form.getRawValue();

  ngOnInit(): void {
    this.loadLogs();
    this.loadUsers();
  }

  applyFilters(): void {
    if (this.loading()) return;

    this.filterError.set('');

    const values = this.form.getRawValue();

    if (values.from && values.to && values.from > values.to) {
      this.filterError.set('From date must be before or equal to To date.');
      return;
    }

    this.appliedFilters = values;
    this.currentPage.set(1);
    this.loadLogs();
  }

  resetFilters(): void {
    if (this.loading()) return;

    this.form.reset();
    this.applyFilters();
  }

  refresh(): void {
    this.loadLogs();
  }

  previousPage(): void {
    if (this.currentPage() > 1 && !this.loading()) {
      this.currentPage.update((page) => page - 1);
      this.loadLogs();
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages() && !this.loading()) {
      this.currentPage.update((page) => page + 1);
      this.loadLogs();
    }
  }

  loadLogs(): void {
    if (this.loading()) return;

    this.loading.set(true);
    this.error.set('');

    const values = this.appliedFilters;

    const query: AuditLogQuery = {
      page: this.currentPage(),
      pageSize: this.pageSize(),
      userId: values.userId ?? undefined,
      action: values.action || undefined,
      from: values.from || undefined,
      to: values.to || undefined,
      search: values.search || undefined,
    };

    this.auditLogService
      .getAll(query)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.logs.set(response.items);
          this.currentPage.set(response.page);
          this.totalCount.set(response.totalCount);
          this.totalPages.set(response.totalPages);
        },
        error: (err: HttpErrorResponse) => {
          this.logs.set([]);
          this.totalCount.set(0);
          this.totalPages.set(0);
          this.error.set(
            err.error?.message ||
              err.error?.detail ||
              err.error?.title ||
              'Failed to load audit logs.',
          );
        },
      });
  }

  private loadUsers(): void {
    this.userService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => this.users.set(users),
        error: () => this.usersError.set('Failed to load users.'),
      });
  }
}
