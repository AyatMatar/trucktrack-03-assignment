import {
  Component,
  ElementRef,
  OnInit,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, finalize } from 'rxjs';
import { UserService } from '../../../core/services/user.service';
import { UserResponse } from '../../../core/models/user.models';
import { UserRole } from '../../../core/models/auth.models';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { AuthService } from '../../../core/services/auth.service';
import { CreateAccount } from '../create-account/create-account';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule, CreateAccount],
  templateUrl: './users.html',
  styleUrls: [
    '../../../shared/styles/admin-page.css',
    '../../../shared/styles/admin-dialog.css',
    './users.css',
  ],
})
export class Users implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly confirmService = inject(ConfirmService);
  // the logged in admin cannot change their own role or deactivate their own account
  protected readonly myId = inject(AuthService).getUserId();
  private readonly userService = inject(UserService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly roles: UserRole[] = ['Admin', 'Dispatcher', 'Driver'];
  readonly filters: ('All' | UserRole)[] = ['All', ...this.roles];
  readonly search = new FormControl('', { nonNullable: true });

  users = signal<UserResponse[]>([]);
  loading = signal(false);
  error = signal('');
  saving = signal(false);

  // role filter and pages are worked out here; the list is small, so the API sends it whole
  readonly roleFilter = signal<'All' | UserRole>('All');
  readonly page = signal(1);
  readonly filtered = computed(() => {
    const role = this.roleFilter();
    return role === 'All' ? this.users() : this.users().filter((u) => u.role === role);
  });
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  readonly currentPage = computed(() => Math.min(this.page(), this.pageCount()));
  readonly rows = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });
  readonly pages = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i + 1));
  readonly from = computed(() => (this.filtered().length ? (this.currentPage() - 1) * PAGE_SIZE + 1 : 0));
  readonly to = computed(() => (this.currentPage() - 1) * PAGE_SIZE + this.rows().length);

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('newUserDialog');

  constructor() {
    this.search.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => {
        this.page.set(1);
        this.loadUsers();
      });

    // /admin/users/new sends the admin here with ?new=1: open the popup straight away
    afterNextRender(() => {
      if (this.route.snapshot.queryParamMap.has('new')) {
        this.openNewUser();
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      }
    });
  }

  ngOnInit(): void {
    if (this.isBrowser) this.loadUsers();
  }

  initials(name: string): string {
    return (
      name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('') || '?'
    );
  }

  setFilter(role: 'All' | UserRole): void {
    this.roleFilter.set(role);
    this.page.set(1);
  }

  goTo(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.pageCount()));
  }

  openNewUser(): void {
    this.dialog()?.nativeElement.showModal();
  }

  closeNewUser(): void {
    this.dialog()?.nativeElement.close();
  }

  // a click on the dark area around the popup closes it
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog()?.nativeElement) this.closeNewUser();
  }

  onUserCreated(): void {
    this.closeNewUser();
    this.loadUsers();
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

  async changeRole(user: UserResponse, select: HTMLSelectElement): Promise<void> {
    const role = select.value as UserRole;

    const sure = await this.confirmService.ask({
      title: 'Change role',
      message: `Change ${user.fullName}'s role from ${user.role} to ${role}?`,
      confirmText: 'Change role',
      tone: 'primary',
    });
    if (!sure) {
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

  async toggleStatus(user: UserResponse): Promise<void> {
    const action = user.isActive ? 'Deactivate' : 'Activate';
    const sure = await this.confirmService.ask({
      title: `${action} account`,
      message: user.isActive
        ? `Deactivate ${user.fullName}? They will not be able to log in.`
        : `Activate ${user.fullName}? They will be able to log in again.`,
      confirmText: action,
      tone: user.isActive ? 'danger' : 'primary',
    });
    if (!sure) return;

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
