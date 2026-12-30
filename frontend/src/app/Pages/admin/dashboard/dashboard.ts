import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { DashboardKpis } from '../../../core/models/dashboard.models';
import { DashboardService } from '../../../core/services/dashboard.service';
import { KpiCards } from './kpi-cards/kpi-cards';
import { DashboardCharts } from './dashboard-charts/dashboard-charts';

// the page loads the numbers once and hands them to the cards and the charts
@Component({
  imports: [DatePipe, KpiCards, DashboardCharts],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly today = new Date();
  readonly kpis = signal<DashboardKpis | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');


  constructor() {
    // this runs in the browser only so the server render never calls the API
    afterNextRender(() => this.load());
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');

    this.dashboard
      .getKpis()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.kpis.set(data),
        error: () => this.error.set('Failed to load the dashboard numbers.'),
      });
  }
}
