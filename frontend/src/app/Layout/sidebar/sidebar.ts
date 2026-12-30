import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  link: string;
  label: string;
  icon: string;
  exact: boolean;
}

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

  // the menu in groups; the administration group is for admins only
  readonly sections = computed(() => {
    const sections: { title: string; items: NavItem[] }[] = [
      {
        title: 'Overview',
        items: [
          { link: '/admin', label: 'Dashboard', icon: 'bi-grid-1x2', exact: true },
          { link: '/admin/live-map', label: 'Live map', icon: 'bi-map', exact: false },
          { link: '/admin/alerts', label: 'Alerts', icon: 'bi-exclamation-triangle', exact: false },
        ],
      },
      {
        title: 'Operations',
        items: [
          { link: '/admin/trips', label: 'Trips', icon: 'bi-signpost-split', exact: false },
          { link: '/admin/trucks', label: 'Trucks', icon: 'bi-truck', exact: false },
          { link: '/admin/customers', label: 'Customers', icon: 'bi-building', exact: false },
          { link: '/admin/zones', label: 'Zones', icon: 'bi-geo-alt', exact: false },
        ],
      },
    ];
    if (this.isAdmin()) {
      sections.push({
        title: 'Administration',
        items: [
          { link: '/admin/users', label: 'Users', icon: 'bi-people', exact: false },
          { link: '/admin/audit-log', label: 'Audit log', icon: 'bi-journal-text', exact: false },
        ],
      });
    }
    return sections;
  });

  constructor() {
    afterNextRender(() => this.isAdmin.set(this.auth.getRole() === 'Admin'));
  }

  closeOnMobile(): void {
    document.getElementById('sidebar')?.classList.remove('show');
  }
}
