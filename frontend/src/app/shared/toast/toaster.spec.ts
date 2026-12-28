import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Toaster } from './toaster';
import { ToastService } from '../../core/services/toast.service';

describe('Toaster', () => {
  let fixture: ComponentFixture<Toaster>;
  let toast: ToastService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Toaster] }).compileComponents();
    fixture = TestBed.createComponent(Toaster);
    toast = TestBed.inject(ToastService);
  });

  it('shows a toast and closes it', () => {
    toast.success('Profile saved.');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.toast-item.success')?.textContent).toContain('Profile saved.');

    (el.querySelector('.toast-close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.toast-item')).toBeNull();
  });

  it('stays on screen while paused and closes after resuming', () => {
    vi.useFakeTimers();
    toast.success('Truck updated.');
    const id = toast.toasts()[0].id;
    vi.advanceTimersByTime(1000);
    toast.pause(id);
    vi.advanceTimersByTime(10000);
    expect(toast.toasts().length).toBe(1);
    toast.resume(id);
    vi.advanceTimersByTime(3100);
    expect(toast.toasts().length).toBe(0);
    vi.useRealTimers();
  });

  it('keeps at most 4 toasts', () => {
    for (let i = 1; i <= 5; i++) toast.error('Error ' + i);
    expect(toast.toasts().length).toBe(4);
    expect(toast.toasts()[0].message).toBe('Error 2');
  });
});
