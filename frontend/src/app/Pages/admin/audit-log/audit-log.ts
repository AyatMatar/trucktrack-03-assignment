import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription, debounceTime, finalize } from 'rxjs';
import { AuditLogItem, AuditLogQuery } from '../../../core/models/audit-log.models';
import { AuditLogService } from '../../../core/services/audit-log.service';
import { UserService } from '../../../core/services/user.service';
import { UserResponse } from '../../../core/models/user.models';
import { pageList } from '../../../shared/paging';

@Component({
  selector: 'app-audit-log',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './audit-log.html',
  styleUrls: [
    '../../../shared/styles/admin-page.css',
    '../../../shared/styles/admin-filters.css',
    './audit-log.css',
  ],
})
export class AuditLog implements OnInit {
  private readonly auditLogService = inject(AuditLogService);
  private readonly userService = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly logs = signal<AuditLogItem[]>([]);
  readonly users = signal<UserResponse[]>([]);

  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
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

  // Filters the list is showing now.
  private readonly applied = signal(this.form.getRawValue());
  private loadSub?: Subscription;

  readonly filtersOpen = signal(false);

  readonly pages = computed(() => pageList(this.currentPage(), this.totalPages()));
  readonly from = computed(() =>
    this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );
  readonly to = computed(() => Math.min(this.currentPage() * this.pageSize(), this.totalCount()));

  // The extra filters in use, shown as chips under the search.
  readonly chips = computed(() => {
    const f = this.applied();
    const list: { key: 'userId' | 'action' | 'dates'; label: string }[] = [];
    if (f.userId !== null) {
      list.push({ key: 'userId', label: 'User: ' + (this.users().find((u) => u.id === f.userId)?.fullName ?? f.userId) });
    }
    if (f.action.trim()) {
      list.push({ key: 'action', label: 'Action: ' + f.action.trim() });
    }
    if (f.from || f.to) {
      list.push({ key: 'dates', label: 'Dates: ' + this.shortDate(f.from) + ' – ' + this.shortDate(f.to) });
    }
    return list;
  });

  readonly hasAnyFilter = computed(() => this.chips().length > 0 || this.applied().search.trim() !== '');

  ngOnInit(): void {
    // Every change filters the list on its own, no Apply button.
    this.form.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyFilters());

    this.loadLogs();
    this.loadUsers();
  }

  applyFilters(): void {
    this.filterError.set('');

    const values = this.form.getRawValue();

    if (values.from && values.to && values.from > values.to) {
      this.filterError.set('From date must be before or equal to To date.');
      return;
    }

    if (JSON.stringify(values) === JSON.stringify(this.applied())) return;

    this.applied.set(values);
    this.currentPage.set(1);
    this.loadLogs();
  }

  resetFilters(): void {
    this.form.reset();
    this.applyFilters();
  }

  removeChip(key: 'userId' | 'action' | 'dates'): void {
    if (key === 'dates') {
      this.form.patchValue({ from: '', to: '' });
    } else if (key === 'action') {
      this.form.controls.action.setValue('');
    } else {
      this.form.controls.userId.setValue(null);
    }
  }

  roleColor(role: string): string {
    return role === 'Admin' ? 'red' : role === 'Dispatcher' ? 'blue' : role === 'Driver' ? 'green' : '';
  }

  goTo(page: number): void {
    if (page !== this.currentPage() && !this.loading()) {
      this.currentPage.set(page);
      this.loadLogs();
    }
  }

  private shortDate(value: string): string {
    if (!value) return '…';
    return new Date(value + 'T00:00:00Z').toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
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
    // A newer request replaces one still running.
    this.loadSub?.unsubscribe();

    this.loading.set(true);
    this.error.set('');

    const values = this.applied();

    const query: AuditLogQuery = {
      page: this.currentPage(),
      pageSize: this.pageSize(),
      userId: values.userId ?? undefined,
      action: values.action.trim() || undefined,
      from: values.from || undefined,
      to: values.to || undefined,
      search: values.search.trim() || undefined,
    };

    this.loadSub = this.auditLogService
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
