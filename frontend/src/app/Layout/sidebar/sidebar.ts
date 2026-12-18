import { Component, afterNextRender, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private readonly auth = inject(AuthService);

  // false on the server no localStorage so set it in the browser after the first render
  readonly isAdmin = signal(false);

  constructor() {
    afterNextRender(() => this.isAdmin.set(this.auth.getRole() === 'Admin'));
  }
  closeOnMobile(): void {
    document.getElementById('sidebar')?.classList.remove('show');
  }
}
