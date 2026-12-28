import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, finalize } from 'rxjs';
import { UserService } from '../../../core/services/user.service';
import { UserResponse } from '../../../core/models/user.models';
import { UserRole } from '../../../core/models/auth.models';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly userService = inject(UserService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly roles: UserRole[] = ['Admin', 'Dispatcher', 'Driver'];
  readonly search = new FormControl('', { nonNullable: true });

  users = signal<UserResponse[]>([]);
  loading = signal(false);
  error = signal('');
  saving = signal(false);

  constructor() {
    this.search.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => this.loadUsers());
  }

  ngOnInit(): void {
    if (this.isBrowser) this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set('');

    const term = this.search.value.trim();
    const request = term ? this.userService.search(term) : this.userService.getAll();

    request
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (users) => this.users.set(users),
        error: () => this.error.set('Failed to load users.'),
      });
  }

  changeRole(user: UserResponse, select: HTMLSelectElement): void {
    const role = select.value as UserRole;

    if (!confirm(`Change ${user.fullName}'s role to ${role}?`)) {
      select.value = user.role;
      return;
    }

    this.saving.set(true);

    this.userService
      .changeRole(user.id, role)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(`${user.fullName} is now ${role}.`);
          this.loadUsers();
        },
        error: () => {
          this.toast.error('Failed to change the role.');
          select.value = user.role;
        },
      });
  }

  toggleStatus(user: UserResponse): void {
    const action = user.isActive ? 'Deactivate' : 'Activate';
    if (!confirm(`${action} ${user.fullName}?`)) return;

    this.saving.set(true);

    this.userService
      .changeStatus(user.id, !user.isActive)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(`${user.fullName} ${user.isActive ? 'deactivated' : 'activated'}.`);
          this.loadUsers();
        },
        error: () => this.toast.error(`Failed to ${action.toLowerCase()} the user.`),
      });
  }
}
