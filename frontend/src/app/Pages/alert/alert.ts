import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertItem, AlertsService, AlertStatus } from '../../core/services/alerts.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  imports: [DatePipe, FormsModule],
  selector: 'app-alerts',
  templateUrl: './alert.html',
  styleUrl: './alert.css',
})
export class Alerts implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly service = inject(AlertsService);

  readonly alerts = signal<AlertItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly filter = signal<AlertStatus | ''>('Open');

  readonly filters: { label: string; value: AlertStatus | '' }[] = [
    { label: 'Open', value: 'Open' },
    { label: 'Acknowledged', value: 'Acknowledged' },
    { label: 'Resolved', value: 'Resolved' },
    { label: 'All', value: '' },
  ];

  // التنبيه الذي نكتب له ملاحظة الحل حالياً
  readonly resolvingId = signal<number | null>(null);
  readonly resolveError = signal<string | null>(null);

  note = '';

  readonly busyId = signal<number | null>(null);

  ngOnInit(): void {
    this.load();
  }

  setFilter(value: AlertStatus | ''): void {
    this.filter.set(value);
    this.cancelResolve();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service.getAlerts(this.filter()).subscribe({
      next: (r) => {
        this.alerts.set(r.items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load alerts.');
        this.loading.set(false);
      },
    });
  }

  // Acknowledge alert no note needed section 5.2 the API saves who handled it
  acknowledge(a: AlertItem): void {
    if (this.busyId() !== null) {
      return;
    }

    this.busyId.set(a.id);
    this.error.set(null);

    this.service.acknowledge(a.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success('Alert acknowledged.');
        this.load();
      },
      error: (e) => {
        this.busyId.set(null);
        this.toast.error(e.error?.detail ?? e.error?.title ?? 'Could not acknowledge the alert.');
      },
    });
  }

  // فتح نموذج كتابة ملاحظة الحل
  openResolve(a: AlertItem): void {
    this.resolvingId.set(a.id);
    this.note = '';
    this.resolveError.set(null);
  }

  // إلغاء العملية
  cancelResolve(): void {
    this.resolvingId.set(null);
    this.note = '';
    this.resolveError.set(null);
  }

  // تأكيد الحل وإرسال الملاحظة (الملاحظة مطلوبة)
  confirmResolve(a: AlertItem): void {
    const text = this.note.trim();

    if (!text) {
      this.resolveError.set('A note is required to resolve the alert.');
      return;
    }

    if (text.length > 500) {
      this.resolveError.set('The note cannot exceed 500 characters.');
      return;
    }

    this.busyId.set(a.id);
    this.resolveError.set(null);

    this.service.resolve(a.id, text).subscribe({
      next: () => {
        this.busyId.set(null);
        this.cancelResolve();
        this.toast.success('Alert resolved.');
        this.load();
      },
      error: (e) => {
        this.busyId.set(null);
        this.toast.error(e.error?.detail ?? e.error?.title ?? 'Could not resolve the alert.');
      },
    });
  }
}
