import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toaster',
  styleUrl: './toaster.css',
  templateUrl: './toaster.html',
})
export class Toaster {
  protected readonly toast = inject(ToastService);
}
