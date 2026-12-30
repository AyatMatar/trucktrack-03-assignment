import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmService } from '../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrls: ['../styles/admin-dialog.css', './confirm-dialog.css'],
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // open the popup when a page asks a question, close it when it is answered
    effect(() => {
      const box = this.dialog().nativeElement;
      if (this.confirm.request() && !box.open) box.showModal();
      if (!this.confirm.request() && box.open) box.close();
    });
  }

  // Escape key or a click on the dark backdrop means "no"
  onClose(): void {
    if (this.confirm.request()) this.confirm.answer(false);
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.confirm.answer(false);
  }
}
