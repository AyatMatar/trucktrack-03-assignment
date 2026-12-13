import { Routes } from '@angular/router';
import { DashboardLayout } from '../../Layout/dashboard-layout/dashboard-layout';
import { Dashboard } from './dashboard/dashboard';
import { Trucks } from './trucks/trucks';
import { Customers } from './customers/customers';

export const adminRoutes: Routes = [
  {
    path: '',
    component: DashboardLayout, // load the sidebar navbar footer and all stuff in all admin related pages.
    children: [
      { path: '', component: Dashboard },
      { path: 'trucks', component: Trucks },
      { path: 'customers', component: Customers },
    ],
  },
];
