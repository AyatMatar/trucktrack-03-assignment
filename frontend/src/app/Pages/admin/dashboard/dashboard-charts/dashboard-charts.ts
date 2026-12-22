import {
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import type {
  BarElement,
  ChartData,
  ChartOptions,
  Plugin,
} from 'chart.js';
import { DashboardKpis } from '../../../../core/models/dashboard.models';
import { DashboardService } from '../../../../core/services/dashboard.service';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const ALERT_TYPE_COLORS: Record<string, string> = {
  Speeding: '#f59e0b',
  RestrictedZone: '#dc2626',
};

const FALLBACK_BAR_COLORS = [
  '#266ed8',
  '#0ea5e9',
  '#10b981',
  '#8b5cf6',
  '#ec4899',
  '#f97316',
];

function parseDateLabel(label: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDayLabel(label: string): string {
  const date = parseDateLabel(label);
  return date ? `${MONTHS[date.getMonth()]} ${date.getDate()}` : label;
}

function formatAlertType(label: string): string {
  return label.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

function alertColor(label: string, index: number): string {
  return ALERT_TYPE_COLORS[label] ?? FALLBACK_BAR_COLORS[index % FALLBACK_BAR_COLORS.length];
}

const barValueLabelsPlugin: Plugin<'bar'> = {
  id: 'barValueLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const dataset = chart.data.datasets[0];

    if (!dataset) {
      return;
    }

    ctx.save();
    ctx.fillStyle = '#343a40';
    ctx.font = '600 12px Poppins, Roboto, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    chart.getDatasetMeta(0).data.forEach((element, index) => {
      const value = dataset.data[index];
      if (typeof value === 'number') {
        const bar = element as BarElement;
        ctx.fillText(String(value), bar.x, bar.y - 6);
      }
    });

    ctx.restore();
  },
};

@Component({
  imports: [BaseChartDirective],
  selector: 'app-dashboard-charts',
  styleUrl: './dashboard-charts.css',
  templateUrl: './dashboard-charts.html',
  providers: [provideCharts(withDefaultRegisterables())],
})
export class DashboardCharts {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly kpis = signal<DashboardKpis | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly lineChartType = 'line' as const;
  readonly barChartType = 'bar' as const;

  readonly lineChartData = computed<ChartData<'line'>>(() => {
    const points = this.kpis()?.tripsCompletedPerDay ?? [];

    return {
      labels: points.map((point) => formatDayLabel(point.label)),
      datasets: [
        {
          label: 'Trips completed',
          data: points.map((point) => point.value),
          borderColor: '#266ed8',
          backgroundColor: 'rgba(38, 110, 216, 0.14)',
          pointBackgroundColor: '#ffffff',
          pointBorderColor: '#266ed8',
          pointBorderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#266ed8',
          borderWidth: 3,
          tension: 0.35,
          fill: true,
        },
      ],
    };
  });

  readonly barChartData = computed<ChartData<'bar'>>(() => {
    const points = this.kpis()?.alertsByType ?? [];
    const colors = points.map((point, index) => alertColor(point.label, index));

    return {
      labels: points.map((point) => formatAlertType(point.label)),
      datasets: [
        {
          label: 'Alerts',
          data: points.map((point) => point.value),
          backgroundColor: colors,
          hoverBackgroundColor: colors,
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 110,
        },
      ],
    };
  });

  readonly lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.parsed.y;
            return `${value} ${value === 1 ? 'trip' : 'trips'} completed`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: '#6c757d',
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 7,
          font: { size: 12 },
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: '#e9ecef' },
        border: { display: false },
        ticks: {
          color: '#6c757d',
          precision: 0,
          font: { size: 12 },
        },
      },
    },
  };

  readonly barChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { top: 20 } },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.parsed.y;
            return `${value} ${value === 1 ? 'alert' : 'alerts'}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: '#6c757d',
          font: { size: 12 },
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: '#e9ecef' },
        border: { display: false },
        ticks: {
          color: '#6c757d',
          precision: 0,
          font: { size: 12 },
        },
      },
    },
  };

  readonly barChartPlugins: Plugin<'bar'>[] = [barValueLabelsPlugin];

  readonly hasTripPoints = computed(
    () => (this.kpis()?.tripsCompletedPerDay.length ?? 0) > 0,
  );
  readonly hasAlertPoints = computed(
    () => (this.kpis()?.alertsByType.length ?? 0) > 0,
  );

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
        error: () => this.error.set('Failed to load the dashboard charts.'),
      });
  }
}
