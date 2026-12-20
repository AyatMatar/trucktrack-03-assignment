
import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AlertItem,
  AlertsService,
  AlertStatus
} from '../../core/services/alerts.service';

@Component({
  imports: [DatePipe, FormsModule],
  selector: 'app-alerts',
  templateUrl: './alert.html',
  styleUrl: './alert.css',
})
export class Alerts implements OnInit {

  private readonly service = inject(AlertsService);

  readonly alerts = signal<AlertItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly filter = signal<AlertStatus | ''>('Open');

  // العملية الحالية
  readonly actionId = signal<number | null>(null);

  readonly actionType = signal<
    'Acknowledge' | 'Resolve' | null
  >(null);

  note = '';

  readonly busyId = signal<number | null>(null);

  ngOnInit(): void {
    this.load();
  }

  setFilter(value: AlertStatus | ''): void {
    this.filter.set(value);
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

  // فتح نموذج كتابة الملاحظة
  openAction(
    a: AlertItem,
    action: 'Acknowledge' | 'Resolve'
  ): void {
    this.actionId.set(a.id);
    this.actionType.set(action);
    this.note = '';
    this.error.set(null);
  }

  // إلغاء العملية
  cancelAction(): void {
    this.actionId.set(null);
    this.actionType.set(null);
    this.note = '';
    this.error.set(null);
  }

  // تأكيد العملية وإرسال الملاحظة
  confirmAction(a: AlertItem): void {

    const text = this.note.trim();

    if (!text) {
      this.error.set('A note is required.');
      return;
    }

    if (text.length > 500) {
      this.error.set('The note cannot exceed 500 characters.');
      return;
    }

    const action = this.actionType();

    if (!action) {
      return;
    }

    this.busyId.set(a.id);
    this.error.set(null);

    const request = action === 'Acknowledge'
      ? this.service.acknowledge(a.id, text)
      : this.service.resolve(a.id, text);

    request.subscribe({
      next: () => {
        this.busyId.set(null);
        this.cancelAction();
        this.load();
      },
      error: (e) => {
        this.busyId.set(null);

        this.error.set(
          e.error?.detail ??
          e.error?.title ??
          `Could not ${action.toLowerCase()} the alert.`
        );
      },
    });
  }
}
