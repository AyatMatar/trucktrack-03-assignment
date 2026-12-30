import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  // danger for delete, deactivate and other actions that remove something
  tone?: 'danger' | 'primary';
}

// asks the user to confirm an action in the app popup instead of the browser confirm box
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<ConfirmOptions | null>(null);
  private resolve?: (answer: boolean) => void;

  ask(options: ConfirmOptions): Promise<boolean> {
    // a new question answers the open one with "no"
    this.resolve?.(false);
    this.request.set(options);
    return new Promise((resolve) => (this.resolve = resolve));
  }

  answer(answer: boolean): void {
    this.resolve?.(answer);
    this.resolve = undefined;
    this.request.set(null);
  }
}
