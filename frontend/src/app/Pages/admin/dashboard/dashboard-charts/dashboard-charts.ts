import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { DashboardKpis } from '../../../../core/models/dashboard.models';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ALERT_TYPE_COLORS: Record<string, { bar: string; track: string }> = {
  Speeding: { bar: '#2166f3', track: 'transparent' },
  RestrictedZone: { bar: '#8fb6ff', track: 'transparent' },
};

const FALLBACK_COLOR = { bar: '#2166f3', track: '#eef3ff' };

// "2026-12-29" -> "Dec 29" (any other label is shown as it is)
function formatDayLabel(label: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label);
  return match ? `${MONTHS[Number(match[2]) - 1]} ${Number(match[3])}` : label;
}

// "RestrictedZone" -> "Restricted zone"
function formatAlertType(label: string): string {
  const words = label.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// chart size in viewBox units (a narrower chart on phones keeps the text readable)
const WIDE = 520;
const NARROW = 360;
const LEFT = 56;
const TOP = 24;
const BOTTOM = 212;

@Component({
  selector: 'app-dashboard-charts',
  styleUrl: './dashboard-charts.css',
  templateUrl: './dashboard-charts.html',
})
export class DashboardCharts {
  private readonly destroyRef = inject(DestroyRef);

  readonly kpis = input.required<DashboardKpis>();

  readonly tripsTotal = computed(() =>
    this.kpis().tripsCompletedPerDay.reduce((sum, p) => sum + p.value, 0),
  );

  // trips completed per day: a smooth line through one point per day
  readonly chart = computed(() => {
    const days = this.kpis().tripsCompletedPerDay;
    const width = this.narrow() ? NARROW : WIDE;
    const right = width - 44; // room for the last day's label
    // label every other day, or every fourth on phones, and always the last
    const every = this.narrow() ? 4 : 2;
    // whole numbers on the axis: 0, half and the top, in steps of 4
    const max = Math.max(4, Math.ceil(Math.max(0, ...days.map((d) => d.value)) / 4) * 4);
    const step = days.length > 1 ? (right - LEFT) / (days.length - 1) : 0;
    const points = days.map((d, i) => ({
      x: LEFT + i * step,
      y: BOTTOM - (d.value / max) * (BOTTOM - TOP),
      label: formatDayLabel(d.label),
      showLabel: days.length <= 4 || (days.length - 1 - i) % every === 0,
      tip: `${d.value} ${d.value === 1 ? 'trip' : 'trips'} completed`,
    }));
    let line = points.length ? `M${points[0].x} ${points[0].y}` : '';
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const mid = (b.x - a.x) / 2;
      line += ` C${a.x + mid} ${a.y} ${b.x - mid} ${b.y} ${b.x} ${b.y}`;
    }
    const first = points[0];
    const last = points[points.length - 1];
    return {
      points,
      line,
      area: points.length ? `${line} L${last.x} ${BOTTOM} L${first.x} ${BOTTOM} Z` : '',
      grid: [max, max / 2, 0].map((value) => ({ value, y: BOTTOM - (value / max) * (BOTTOM - TOP) })),
      width,
      step: step || right - LEFT,
      left: LEFT,
      right,
      top: TOP,
      bottom: BOTTOM,
    };
  });

  // on-time donut: the blue arc is the on-time share, ticks fill the rest of the ring
  readonly donut = computed(() => {
    const rate = Math.min(Math.max(this.kpis().onTimeRate, 0), 100) / 100;
    const radius = 117.5;
    const circumference = 2 * Math.PI * radius;
    const ticks: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const total = 120;
    for (let i = 0; i < total; i++) {
      const share = i / total;
      if (share < rate + 0.01 || share > 0.995) continue;
      const angle = share * 2 * Math.PI - Math.PI / 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ticks.push({ x1: 150 + 90 * cos, y1: 150 + 90 * sin, x2: 150 + 145 * cos, y2: 150 + 145 * sin });
    }
    const percent = Math.round(rate * 1000) / 10;
    return {
      rate: percent,
      late: Math.round((100 - percent) * 10) / 10,
      radius,
      dash: `${circumference * rate} ${circumference}`,
      restDash: `${circumference * (1 - rate)} ${circumference}`,
      restOffset: -circumference * rate,
      ticks,
    };
  });

  // alerts by type: each bar is measured against the biggest type
  readonly alerts = computed(() => {
    const types = this.kpis().alertsByType;
    const max = Math.max(0, ...types.map((t) => t.value));
    return types.map((t) => ({
      label: formatAlertType(t.label),
      value: t.value,
      width: max ? (t.value / max) * 100 : 0,
      ...(ALERT_TYPE_COLORS[t.label] ?? FALLBACK_COLOR),
    }));
  });

  readonly alertsTotal = computed(() => this.alerts().reduce((sum, a) => sum + a.value, 0));

  // the tooltip shown over a chart part on hover or keyboard focus
  readonly tip = signal<{ chart: 'donut' | 'days'; x: number; y: number; title: string; text: string } | null>(null);
  readonly hoveredDay = signal<number | null>(null);
  private readonly reducedMotion = signal(false);
  readonly narrow = signal(false);

  private readonly linePath = viewChild<ElementRef<SVGPathElement>>('linePath');
  private readonly lineChart = viewChild<ElementRef<SVGSVGElement>>('lineChart');
  private readonly truck = viewChild<ElementRef<HTMLElement>>('truck');
  private truckAnimation: Animation | null = null;
  private chartResize: ResizeObserver | null = null;

  constructor() {
    afterNextRender(() => {
      this.reducedMotion.set(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const phone = window.matchMedia('(max-width: 575.98px)');
      const update = () => this.narrow.set(phone.matches);
      update();
      phone.addEventListener('change', update);
      this.destroyRef.onDestroy(() => phone.removeEventListener('change', update));
    });

    // (re)start the truck whenever the line is drawn or changes, and again when the chart is resized
    afterRenderEffect(() => {
      const path = this.linePath()?.nativeElement;
      const svg = this.lineChart()?.nativeElement;
      const truck = this.truck()?.nativeElement;
      const reduced = this.reducedMotion();
      this.chart();
      this.chartResize?.disconnect();
      if (!path || !svg || !truck) return;
      const width = this.chart().width;
      this.chartResize = new ResizeObserver(() => this.drive(path, svg, truck, reduced, width));
      this.chartResize.observe(svg);
    });

    this.destroyRef.onDestroy(() => {
      this.chartResize?.disconnect();
      this.truckAnimation?.cancel();
    });
  }

  showTip(event: Event, chart: 'donut' | 'days', title: string, text: string, day: number | null = null): void {
    const target = event.currentTarget as Element;
    const box = target.closest('.chart-box')?.getBoundingClientRect();
    if (!box) return;
    let x: number;
    let y: number;
    if (event instanceof MouseEvent) {
      x = event.clientX - box.left;
      y = event.clientY - box.top;
    } else {
      const rect = target.getBoundingClientRect();
      x = rect.left + rect.width / 2 - box.left;
      y = rect.top + rect.height / 2 - box.top;
    }
    this.tip.set({ chart, x, y, title, text });
    this.hoveredDay.set(day);
  }

  hideTip(): void {
    this.tip.set(null);
    this.hoveredDay.set(null);
  }

  // the truck drives along the line from the first day to today, waits there, then drives again.
  // The route is worked out once and handed to the browser as an animation, so no code runs on each frame.
  private drive(path: SVGPathElement, svg: SVGSVGElement, truck: HTMLElement, reduced: boolean, width: number): void {
    this.truckAnimation?.cancel();
    const chart = svg.getBoundingClientRect();
    const box = truck.parentElement?.getBoundingClientRect();
    const length = path.getTotalLength();
    if (!box || !chart.width || !length) return;

    // chart units to pixels inside the chart box
    const scale = chart.width / width;
    const left = chart.left - box.left;
    const top = chart.top - box.top;
    const placeAt = (at: number, bob = 0) => {
      const a = path.getPointAtLength(Math.max(0, at - 1));
      const b = path.getPointAtLength(Math.min(length, at + 1));
      const p = path.getPointAtLength(at);
      // follow the slope, but never tip over more than 35 degrees
      const angle = Math.max(-35, Math.min(35, (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI));
      return `translate(${left + p.x * scale}px, ${top + (p.y + bob) * scale}px) rotate(${angle}deg) scale(${scale}) translate(-17px, -27px)`;
    };

    // reduced motion: park the truck on today without moving
    if (reduced) {
      truck.style.transform = placeAt(length);
      truck.style.opacity = '1';
      return;
    }

    const driveMs = 6000;
    const parkMs = 3500;
    const fadeMs = 300;
    const total = driveMs + parkMs;
    const frames: Keyframe[] = [];

    // driving: ease in and out along the line, fading in at the start
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const eased = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const time = k * driveMs;
      frames.push({ offset: time / total, transform: placeAt(eased * length), opacity: Math.min(1, time / fadeMs) });
    }

    // parked on today: small engine shake, then fade out before the next drive
    const shakes = 24;
    for (let i = 1; i <= shakes; i++) {
      const parked = (i / shakes) * parkMs;
      frames.push({
        offset: (driveMs + parked) / total,
        transform: placeAt(length, i % 2 ? 0.6 : -0.6),
        opacity: Math.max(0, Math.min(1, (parkMs - parked) / fadeMs)),
      });
    }

    this.truckAnimation = truck.animate(frames, { duration: total, iterations: Infinity });
  }
}
