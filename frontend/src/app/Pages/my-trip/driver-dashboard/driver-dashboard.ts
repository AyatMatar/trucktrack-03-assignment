import { Component, DestroyRef, ElementRef, afterNextRender, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { DriverDashboard } from '../../../core/models/dashboard.models';
import { DashboardService } from '../../../core/services/dashboard.service';
import { MyTrip, MyTripsService } from '../../../core/services/my-trip.service';

// FR-27: the driver's month at a glance (trips, on-time rate and alerts)
@Component({
  selector: 'app-driver-dashboard',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './driver-dashboard.html',
  styleUrl: './driver-dashboard.css',
})
export class DriverDashboardCards {
  private readonly dashboard = inject(DashboardService);
  private readonly tripsService = inject(MyTripsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly today = new Date();

  readonly stats = signal<DriverDashboard | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly trips = signal<MyTrip[]>([]);
  readonly tripsLoading = signal(true);
  readonly tripsError = signal('');

  // number of trips delivered on time, from the rate and the delivered count
  readonly onTimeCount = computed(() => {
    const stats = this.stats();
    return stats ? Math.round((stats.onTimeRate * stats.deliveredThisMonth) / 100) : 0;
  });

  // on-time donut: the blue arc is the on-time share, ticks fill the rest of the ring
  readonly donut = computed(() => {
    const rate = Math.min(Math.max(this.stats()?.onTimeRate ?? 0, 0), 100) / 100;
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
    const stats = this.stats();
    const delivered = stats?.deliveredThisMonth ?? 0;
    const onTime = this.onTimeCount();
    const percent = Math.round(rate * 1000) / 10;
    return {
      radius,
      dash: `${circumference * rate} ${circumference}`,
      restDash: `${circumference * (1 - rate)} ${circumference}`,
      restOffset: -circumference * rate,
      ticks,
      onTimeTip: `${onTime} of ${delivered} trips · ${percent}%`,
      lateTip: `${delivered - onTime} of ${delivered} trips · ${Math.round((100 - percent) * 10) / 10}%`,
    };
  });

  // delivered trips per week for the last 6 weeks (weeks start on Monday)
  readonly weeks = computed(() => {
    const monday = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 35);
    const weeks = Array.from({ length: 6 }, (_, i) => {
      const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i * 7);
      return { start, end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7), count: 0 };
    });
    for (const trip of this.trips()) {
      if (trip.status !== 'Delivered' && trip.status !== 'Completed') continue;
      const day = new Date(trip.expectedArrival);
      const week = weeks.find((w) => day >= w.start && day < w.end);
      if (week) week.count++;
    }
    return weeks;
  });

  readonly chart = computed(() => {
    const weeks = this.weeks();
    // whole numbers on the axis: 0, half and the top, in steps of 6
    const max = Math.max(6, Math.ceil(Math.max(...weeks.map((w) => w.count)) / 6) * 6);
    const left = 56;
    const right = 476; // room for the last week's label
    const top = 24;
    const bottom = 212;
    const step = (right - left) / (weeks.length - 1);
    const total = weeks.reduce((sum, w) => sum + w.count, 0);
    const points = weeks.map((w, i) => ({
      x: left + i * step,
      y: bottom - (w.count / max) * (bottom - top),
      count: w.count,
      label: w.start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      tip: `${w.count} ${w.count === 1 ? 'delivery' : 'deliveries'} · ${total ? Math.round((w.count / total) * 1000) / 10 : 0}% of 6 weeks`,
    }));
    let line = `M${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const mid = (b.x - a.x) / 2;
      line += ` C${a.x + mid} ${a.y} ${b.x - mid} ${b.y} ${b.x} ${b.y}`;
    }
    const last = points[points.length - 1];
    return {
      points,
      line,
      area: `${line} L${last.x} ${bottom} L${points[0].x} ${bottom} Z`,
      grid: [max, max / 2, 0].map((value) => ({ value, y: bottom - (value / max) * (bottom - top) })),
      step,
      left,
      right,
      top,
      bottom,
      range: `${points[0].label} to today`,
    };
  });

  // the tooltip shown over a chart part on hover or keyboard focus
  readonly tip = signal<{ chart: 'donut' | 'weeks'; x: number; y: number; title: string; text: string } | null>(null);
  readonly hoveredWeek = signal<number | null>(null);
  readonly reducedMotion = signal(false);

  private readonly linePath = viewChild<ElementRef<SVGPathElement>>('linePath');
  private readonly lineChart = viewChild<ElementRef<SVGSVGElement>>('lineChart');
  private readonly truck = viewChild<ElementRef<HTMLElement>>('truck');
  private truckAnimation: Animation | null = null;
  private chartResize: ResizeObserver | null = null;

  showTip(event: Event, chart: 'donut' | 'weeks', title: string, text: string, week: number | null = null): void {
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
    this.hoveredWeek.set(week);
  }

  hideTip(): void {
    this.tip.set(null);
    this.hoveredWeek.set(null);
  }

  constructor() {
    afterNextRender(() => {
      this.reducedMotion.set(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.load();
      this.loadTrips();
    });

    // (re)start the truck whenever the weekly line is drawn or changes, and again when the chart is resized
    afterRenderEffect(() => {
      const path = this.linePath()?.nativeElement;
      const svg = this.lineChart()?.nativeElement;
      const truck = this.truck()?.nativeElement;
      const reduced = this.reducedMotion();
      this.chart();
      this.chartResize?.disconnect();
      if (!path || !svg || !truck) return;
      this.chartResize = new ResizeObserver(() => this.drive(path, svg, truck, reduced));
      this.chartResize.observe(svg);
    });
    this.destroyRef.onDestroy(() => {
      this.chartResize?.disconnect();
      this.truckAnimation?.cancel();
    });
  }

  // the truck drives along the line from the first week to this week, waits there, then drives again.
  // The route is worked out once and handed to the browser as an animation, so no code runs on each frame.
  private drive(path: SVGPathElement, svg: SVGSVGElement, truck: HTMLElement, reduced: boolean): void {
    this.truckAnimation?.cancel();
    const chart = svg.getBoundingClientRect();
    const box = truck.parentElement?.getBoundingClientRect();
    if (!box || !chart.width) return;

    // chart units (viewBox 520 wide) to pixels inside the chart box
    const scale = chart.width / 520;
    const left = chart.left - box.left;
    const top = chart.top - box.top;
    const length = path.getTotalLength();
    const placeAt = (at: number, bob = 0) => {
      const a = path.getPointAtLength(Math.max(0, at - 1));
      const b = path.getPointAtLength(Math.min(length, at + 1));
      const p = path.getPointAtLength(at);
      // follow the slope, but never tip over more than 35 degrees
      const angle = Math.max(-35, Math.min(35, (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI));
      return `translate(${left + p.x * scale}px, ${top + (p.y + bob) * scale}px) rotate(${angle}deg) scale(${scale}) translate(-17px, -27px)`;
    };

    // reduced motion: park the truck on this week without moving
    if (reduced) {
      truck.style.transform = placeAt(length);
      truck.style.opacity = '1';
      return;
    }

    const driveMs = 5500;
    const parkMs = 3500;
    const fadeMs = 300;
    const total = driveMs + parkMs;
    const frames: Keyframe[] = [];

    // driving: ease in and out along the line, fading in at the start
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const eased = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const time = k * driveMs;
      frames.push({ offset: time / total, transform: placeAt(eased * length), opacity: Math.min(1, time / fadeMs) });
    }

    // parked on this week: small engine shake, then fade out before the next drive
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

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.dashboard
      .getMyDashboard()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.stats.set(data),
        error: () => this.error.set('Failed to load your dashboard.'),
      });
  }

  loadTrips(): void {
    this.tripsLoading.set(true);
    this.tripsError.set('');
    this.tripsService
      .getMyTrips(1, 50)
      .pipe(
        finalize(() => this.tripsLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page) => this.trips.set(page.items),
        error: () => this.tripsError.set('Could not load your trips.'),
      });
  }

}
