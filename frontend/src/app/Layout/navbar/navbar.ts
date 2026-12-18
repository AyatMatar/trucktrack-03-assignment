import { Component } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-navbar',
  imports: [NgClass, RouterLink],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  openMenu = '';

  toggle(menu: string): void {
    this.openMenu = this.openMenu === menu ? '' : menu;
  }
  toggleSidebar(): void {
    // support proper responsiveness on mobile view
    const isMobile = window.innerWidth < 992;
    document.getElementById('sidebar')?.classList.toggle(isMobile ? 'show' : 'collapsed');
  }
}
