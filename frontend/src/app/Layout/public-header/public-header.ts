import { Component } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-public-header',
  imports: [RouterLink, RouterLinkActive, NgClass],
  templateUrl: './public-header.html',
  styleUrl: './public-header.css',
})
export class PublicHeader {
  isMenuOpen = false;

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
    document.body.classList.toggle('mobile-nav-active', this.isMenuOpen);
  }
  closeMenu(): void {
    this.isMenuOpen = false;
    document.body.classList.remove('mobile-nav-active');
  }
}
