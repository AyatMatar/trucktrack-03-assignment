import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AlertItem, AlertsService, AlertStatus } from '../../core/services/alerts.service';
import { ToastService } from '../../core/services/toast.service';
import { pageList } from '../../shared/paging';

const PAGE_SIZE = 10;

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-alerts',
  templateUrl: './alert.html',
  styleUrls: [
    '../../shared/styles/admin-page.css',
    '../../shared/styles/admin-dialog.css',
    './alert.css',
  ],
})
export class Alerts implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly service = inject(AlertsService);
  private readonly resolveDialog = viewChild<ElementRef<HTMLDialogElement>>('resolveDialog');

  readonly alerts = signal<AlertItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly filter = signal<AlertStatus | ''>('Open');

  readonly currentPage = signal(1);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly pages = computed(() => pageList(this.currentPage(), this.totalPages()));
  readonly from = computed(() => (this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * PAGE_SIZE + 1));
  readonly to = computed(() => Math.min(this.currentPage() * PAGE_SIZE, this.totalCount()));

  readonly filters: { label: string; value: AlertStatus | '' }[] = [
    { label: 'Open', value: 'Open' },
    { label: 'Acknowledged', value: 'Acknowledged' },
    { label: 'Resolved', value: 'Resolved' },
    { label: 'All', value: '' },
  ];

  // The alert whose resolution note is being written, shown in the popup.
  readonly resolving = signal<AlertItem | null>(null);
  readonly resolveError = signal<string | null>(null);

  note = '';

  readonly busyId = signal<number | null>(null);

  ngOnInit(): void {
    this.load();
  }

  setFilter(value: AlertStatus | ''): void {
    this.filter.set(value);
    this.currentPage.set(1);
    this.load();
  }

  goTo(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.currentPage() && !this.loading()) {
      this.currentPage.set(page);
      this.load();
    }
  }

  statusColor(status: AlertStatus): string {
    return status === 'Open' ? 'red' : status === 'Acknowledged' ? 'orange' : 'green';
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service.getAlerts(this.filter(), this.currentPage(), PAGE_SIZE).subscribe({
      next: (r) => {
        this.alerts.set(r.items);
        this.totalCount.set(r.totalCount);
        this.totalPages.set(r.totalPages);
        this.loading.set(false);

        // The last alert of a page was handled: go back one page.
        if (r.items.length === 0 && this.currentPage() > 1) {
          this.currentPage.update((page) => page - 1);
          this.load();
        }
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

  // Opens the popup to write the resolution note
  openResolve(a: AlertItem): void {
    this.resolving.set(a);
    this.note = '';
    this.resolveError.set(null);
    this.resolveDialog()?.nativeElement.showModal();
  }

  cancelResolve(): void {
    this.resolving.set(null);
    this.note = '';
    this.resolveError.set(null);
    const dialog = this.resolveDialog()?.nativeElement;
    if (dialog?.open) dialog.close();
  }

  // A click on the dark backdrop closes the popup.
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.resolveDialog()?.nativeElement && this.busyId() === null) {
      this.cancelResolve();
    }
  }

  // Sends the note; the note is required (section 5.2)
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
        // Shown inside the popup, a toast would sit behind it.
        this.resolveError.set(e.error?.detail ?? e.error?.title ?? 'Could not resolve the alert.');
      },
    });
  }
}
