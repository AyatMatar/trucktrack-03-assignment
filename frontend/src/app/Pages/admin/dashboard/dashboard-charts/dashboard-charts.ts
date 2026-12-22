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
import {
  ChartPoint,
  DashboardKpis,
} from '../../../../core/models/dashboard.models';
import { DashboardService } from '../../../../core/services/dashboard.service';

interface LinePoint {
  x: number;
  y: number;
  value: number;
  label: string;
  fullLabel: string;
}

interface AxisTick {
  y: number;
  value: number;
}

interface XAxisLabel {
  x: number;
  label: string;
}

interface LineChartGeometry {
  points: LinePoint[];
  linePath: string;
  areaPath: string;
  yTicks: AxisTick[];
  xLabels: XAxisLabel[];
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface BarDatum {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  centerX: number;
  value: number;
  label: string;
  color: string;
}

interface BarChartGeometry {
  bars: BarDatum[];
  yTicks: AxisTick[];
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const CHART_WIDTH = 600;
const CHART_HEIGHT = 260;
const MARGIN = { top: 24, right: 18, bottom: 34, left: 42 } as const;
const Y_TICK_COUNT = 4;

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

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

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

function formatDayTitle(label: string): string {
  const date = parseDateLabel(label);
  return date
    ? `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
    : label;
}

function formatAlertType(label: string): string {
  return label.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

function alertColor(label: string, index: number): string {
  return ALERT_TYPE_COLORS[label] ?? FALLBACK_BAR_COLORS[index % FALLBACK_BAR_COLORS.length];
}

function niceStep(raw: number): number {
  const exponent = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / exponent;
  const niceFraction =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 3 ? 3 : fraction <= 5 ? 5 : 10;

  return niceFraction * exponent;
}

function buildScale(values: number[]): { max: number; ticks: number[] } {
  const dataMax = values.reduce((max, value) => Math.max(max, value), 0);
  const rawStep = Math.max(dataMax, 1) / Y_TICK_COUNT;
  const step = Math.max(1, niceStep(rawStep));
  const max = step * Y_TICK_COUNT;
  const ticks = Array.from({ length: Y_TICK_COUNT + 1 }, (_, index) => index * step);

  return { max, ticks };
}

function buildLineChart(points: ChartPoint[]): LineChartGeometry {
  const left = MARGIN.left;
  const right = CHART_WIDTH - MARGIN.right;
  const top = MARGIN.top;
  const bottom = CHART_HEIGHT - MARGIN.bottom;
  const plotWidth = right - left;
  const plotHeight = bottom - top;
  const { max, ticks } = buildScale(points.map((point) => point.value));

  const linePoints: LinePoint[] = points.map((point, index) => {
    const x =
      points.length <= 1
        ? left + plotWidth / 2
        : left + (index / (points.length - 1)) * plotWidth;
    const y = bottom - (point.value / max) * plotHeight;

    return {
      x: round(x),
      y: round(y),
      value: point.value,
      label: formatDayLabel(point.label),
      fullLabel: formatDayTitle(point.label),
    };
  });

  const linePath = linePoints
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
  const areaPath =
    linePoints.length > 0
      ? `${linePath} L ${linePoints[linePoints.length - 1].x} ${bottom} L ${linePoints[0].x} ${bottom} Z`
      : '';

  const yTicks = ticks.map((value) => ({
    value,
    y: round(bottom - (value / max) * plotHeight),
  }));

  const labelStep = points.length > 8 ? Math.ceil(points.length / 7) : 1;
  const xLabels = linePoints
    .filter((_, index) => index % labelStep === 0)
    .map((point) => ({ x: point.x, label: point.label }));

  return {
    points: linePoints,
    linePath,
    areaPath,
    yTicks,
    xLabels,
    left,
    right,
    top,
    bottom,
  };
}

function buildBarChart(points: ChartPoint[]): BarChartGeometry {
  const left = MARGIN.left;
  const right = CHART_WIDTH - MARGIN.right;
  const top = MARGIN.top;
  const bottom = CHART_HEIGHT - MARGIN.bottom;
  const plotWidth = right - left;
  const plotHeight = bottom - top;
  const { max, ticks } = buildScale(points.map((point) => point.value));
  const bandWidth = points.length > 0 ? plotWidth / points.length : plotWidth;
  const barWidth = Math.min(110, Math.max(24, bandWidth * 0.45));

  const bars: BarDatum[] = points.map((point, index) => {
    const centerX = left + bandWidth * (index + 0.5);
    const height = (point.value / max) * plotHeight;

    return {
      x: round(centerX - barWidth / 2),
      y: round(bottom - height),
      width: round(barWidth),
      height: round(height),
      radius: round(Math.min(6, height / 2)),
      centerX: round(centerX),
      value: point.value,
      label: formatAlertType(point.label),
      color: alertColor(point.label, index),
    };
  });

  const yTicks = ticks.map((value) => ({
    value,
    y: round(bottom - (value / max) * plotHeight),
  }));

  return { bars, yTicks, left, right, top, bottom };
}

@Component({
  imports: [],
  selector: 'app-dashboard-charts',
  styleUrl: './dashboard-charts.css',
  templateUrl: './dashboard-charts.html',
})
export class DashboardCharts {
  private readonly dashboard = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly kpis = signal<DashboardKpis | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly lineChart = computed(() =>
    buildLineChart(this.kpis()?.tripsCompletedPerDay ?? []),
  );
  readonly barChart = computed(() =>
    buildBarChart(this.kpis()?.alertsByType ?? []),
  );
  readonly hasTripPoints = computed(() => this.lineChart().points.length > 0);
  readonly hasAlertPoints = computed(() => this.barChart().bars.length > 0);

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
