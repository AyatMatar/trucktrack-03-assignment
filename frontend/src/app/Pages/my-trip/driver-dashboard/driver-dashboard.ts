import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { DriverDashboard } from '../../../core/models/dashboard.models';
import { DashboardService } from '../../../core/services/dashboard.service';

@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-driver-dashboard',
  styleUrl: './driver-dashboard.css',
  templateUrl: './driver-dashboard.html',
})
export class DriverDashboardCards {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly stats = signal<DriverDashboard | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly today = new Date();

  constructor() {
    afterNextRender(() => this.load());
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');

    this.dashboard
      .getMyDashboard()
      .pipe(finalize(() => this.loading.set(false)),takeUntilDestroyed(this.destroyRef),)
      .subscribe({ next: (data) => this.stats.set(data),error: () => this.error.set('Failed to load your dashboard.'),});
  }
}
