import { Router, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { DashboardLayout } from '../../Layout/dashboard-layout/dashboard-layout';
import { Dashboard } from './dashboard/dashboard';
import { Trucks } from './trucks/trucks';
import { Customers } from './customers/customers';
import { Zones } from './zones/zones';
import { CustomerDetails } from './customer-details/customer-details';
import { Users } from './users/users';
import { Profile } from './profile/profile';
import { CreateTrip } from './create-trip/create-trip';
import { Trips } from './trips/trips';
import { roleGuard } from '../../core/guards/role.guard';
import { LiveMap } from '../live-map/live-map';
import { Alerts } from '../alert/alert';
import { TripDetails } from './trip-details/trip-details';
import { AuditLog } from './audit-log/audit-log';

export const adminRoutes: Routes = [
  {
    path: '',
    component: DashboardLayout, // load the sidebar navbar footer and all stuff in all admin related pages.
    children: [
      { path: '', component: Dashboard },
      {
        path: 'users',
        component: Users,
        // can activate holds the list of guards that run before the route opens
        canActivate: [roleGuard(['Admin'])],
      },
      { path: 'trucks', component: Trucks },
      { path: 'customers', component: Customers },
      { path: 'customers/:id', component: CustomerDetails },
      { path: 'zones', component: Zones },
      // new users are created in a popup on the users page; the old link opens it there
      {
        path: 'users/new',
        redirectTo: () => inject(Router).createUrlTree(['/admin/users'], { queryParams: { new: 1 } }),
      },
      { path: 'profile', component: Profile },
      { path: 'trips', component: Trips },
      { path: 'trips/new', component: CreateTrip },
      { path: 'trips/:id/edit', component: CreateTrip },
      { path: 'trips/:id', component: TripDetails },
       { path: 'live-map',component: LiveMap, canActivate: [roleGuard(['Admin', 'Dispatcher'])]},
       { path: 'alerts', component: Alerts, canActivate: [roleGuard(['Admin', 'Dispatcher'])] },
      // Reports now opens as a popup on the trips page.
      {
        path: 'reports',
        redirectTo: () => inject(Router).createUrlTree(['/admin/trips'], { queryParams: { export: 1 } }),
      },
      { path: 'audit-log', component: AuditLog, canActivate: [roleGuard(['Admin'])] },
    ],
  },
];
