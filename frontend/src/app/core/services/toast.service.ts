import { Service, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  title: string;
  message: string;
  duration: number;
}

// short messages shown in the corner after an action, they close by themselves
@Service()
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, { handle?: ReturnType<typeof setTimeout>; endsAt: number; left: number }>();
  readonly toasts = signal<Toast[]>([]);

  success(message: string): void {
    this.show('success', message, 4000);
  }

  error(message: string): void {
    this.show('error', message, 6000);
  }

  info(message: string): void {
    this.show('info', message, 4000);
  }

  // the mouse is on the toast, so hold it on screen
  pause(id: number): void {
    const timer = this.timers.get(id);
    if (!timer?.handle) return;
    clearTimeout(timer.handle);
    timer.handle = undefined;
    timer.left = Math.max(0, timer.endsAt - Date.now());
  }

  // carry on from the time that was left
  resume(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.handle) return;
    this.start(id, timer.left);
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id)?.handle);
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(type: ToastType, message: string, duration: number): void {
    const id = this.nextId++;
    // keep at most 4 on screen, the oldest goes first
    const list = this.toasts();
    if (list.length >= 4) this.dismiss(list[0].id);
    const title = type === 'success' ? 'Success' : type === 'error' ? 'Something went wrong' : 'Notice';
    this.toasts.update((all) => [...all, { id, type, title, message, duration }]);
    if (typeof window !== 'undefined') this.start(id, duration);
  }

  private start(id: number, ms: number): void {
    this.timers.set(id, { handle: setTimeout(() => this.dismiss(id), ms), endsAt: Date.now() + ms, left: ms });
  }
}
