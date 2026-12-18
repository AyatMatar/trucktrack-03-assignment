import { Component, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  imports: [NgClass, RouterLink],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  openMenu = '';

  toggle(menu: string): void {
    this.openMenu = this.openMenu === menu ? '' : menu;
  }
  toggleSidebar(): void {
    // support proper responsiveness on mobile view
    const isMobile = window.innerWidth < 992;
    document.getElementById('sidebar')?.classList.toggle(isMobile ? 'show' : 'collapsed');
  }
  logout(): void {
    this.auth.logout();
    this.openMenu = '';
    this.router.navigate(['/login']);
  }
}
