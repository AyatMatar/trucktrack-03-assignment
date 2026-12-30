import { Component, inject, DOCUMENT, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Navbar } from '../navbar/navbar';
import { DashboardFooter } from '../dashboard-footer/dashboard-footer';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
// this file main purpose to load admin styles when we go to admin/ other than that the pages template styles will overthrow it.

@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterOutlet, Sidebar, Navbar, DashboardFooter, ConfirmDialog],
  templateUrl: './dashboard-layout.html',
})
export class DashboardLayout implements OnInit, OnDestroy {
  private document = inject(DOCUMENT);
  private links: HTMLLinkElement[] = [];
  // fix the truck icon load in sidebar
  private styles = [
    'dashboard/css/app.css',
    'site/vendor/bootstrap-icons/bootstrap-icons.css',
    // the Inter font used by the driver pages, so both sides look the same
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
  ];

  ngOnInit(): void {
    for (const href of this.styles) {
      let link = this.document.head.querySelector<HTMLLinkElement>(`link[rel="stylesheet"][href="${href}"]`);
      if (!link) {
        link = this.document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        this.document.head.appendChild(link);
      }
      this.links.push(link);
    }
  }

  ngOnDestroy(): void {
    this.links.forEach((link) => link.remove());
  }
}
