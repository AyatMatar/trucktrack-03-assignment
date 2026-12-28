import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  ReportFormat,
  ReportService,
} from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-reports',
  imports: [ReactiveFormsModule],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class Reports {
  private readonly toast = inject(ToastService);
  private readonly reportService = inject(ReportService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    from: ['', Validators.required],
    to: ['', Validators.required],
  });

  exportReport(format: ReportFormat): void {
    if (this.loading()) {
      return;
    }

    this.error.set('');
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.error.set('Please select both dates.');
      return;
    }

    const { from, to } = this.form.getRawValue();

    if (from > to) {
      this.error.set('From date must be on or before To date.');
      return;
    }

    this.loading.set(true);

    this.reportService
      .exportTrips(from, to, format)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (file) => {
          const extension = format === 'Excel' ? 'xlsx' : 'pdf';

          const fileName =
            `TripReport_${from.replaceAll('-', '')}_${to.replaceAll('-', '')}.${extension}`;

          this.downloadFile(file, fileName);
          this.toast.success(`${format} report downloaded.`);
        },
        error: () => {
          this.toast.error('Failed to export the trip report. Please try again.');
        },
      });
  }

  private downloadFile(file: Blob, fileName: string): void {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');

    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}