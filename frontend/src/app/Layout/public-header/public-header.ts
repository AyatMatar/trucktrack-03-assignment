import { Component, afterNextRender, inject, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-public-header',
  imports: [RouterLink, RouterLinkActive, NgClass],
  templateUrl: './public-header.html',
  styleUrl: './public-header.css',
  host: {
    '(window:scroll)': 'onScroll()',
  },
})
export class PublicHeader {
  private readonly auth = inject(AuthService);

  isMenuOpen = false;

  // the bar is see-through over the hero and turns solid once the page scrolls
  readonly scrolled = signal(false);

  // logged-in users get a link back to their own pages instead of Login
  readonly workspace = signal<{ label: string; link: string } | null>(null);

  constructor() {
    // the session lives in localStorage, so read it in the browser only
    afterNextRender(() => {
      if (!this.auth.getToken()) return;
      const role = this.auth.getRole();
      if (role === 'Driver') this.workspace.set({ label: 'My trips', link: '/my-trips' });
      else if (role === 'Admin' || role === 'Dispatcher') {
        this.workspace.set({ label: 'Dashboard', link: '/admin' });
      }
    });
  }

  onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
    document.body.classList.toggle('mobile-nav-active', this.isMenuOpen);
  }
  closeMenu(): void {
    this.isMenuOpen = false;
    document.body.classList.remove('mobile-nav-active');
  }
}
