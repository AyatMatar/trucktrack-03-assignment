import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { DashboardKpis } from '../../../../core/models/dashboard.models';
import { DashboardService } from '../../../../core/services/dashboard.service';

@Component({
  imports: [DecimalPipe],
  selector: 'app-kpi-cards',
  styleUrl: './kpi-cards.css',
  templateUrl: './kpi-cards.html',
})
export class KpiCards {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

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
