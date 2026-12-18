import { Routes } from '@angular/router';
import { DashboardLayout } from '../../Layout/dashboard-layout/dashboard-layout';
import { Dashboard } from './dashboard/dashboard';
import { Trucks } from './trucks/trucks';
import { Customers } from './customers/customers';
import { Zones } from './zones/zones';
import { CustomerDetails } from './customer-details/customer-details';
import { CreateAccount } from './create-account/create-account';
import { Users } from './users/users';
import { Profile } from './profile/profile';
import { CreateTrip } from './create-trip/create-trip';

export const adminRoutes: Routes = [
  {
    path: '',
    component: DashboardLayout, // load the sidebar navbar footer and all stuff in all admin related pages.
    children: [
      { path: '', component: Dashboard },
      { path: 'users', component: Users },
      { path: 'trucks', component: Trucks },
      { path: 'customers', component: Customers },
      { path: 'customers/:id', component: CustomerDetails },
      { path: 'zones', component: Zones },
      { path: 'users/new', component: CreateAccount },
      { path: 'profile', component: Profile },
      { path: 'trips/new', component: CreateTrip },
    ],
  },
];
