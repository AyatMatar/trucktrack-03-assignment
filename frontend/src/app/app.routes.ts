import { Routes } from '@angular/router';
import { PublicLayout } from './Layout/public-layout/public-layout';
import { Home } from './Pages/home/home';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout, // Loads header footer and pages template CSS applies only to the pages in children..
    children: [
      { path: '', component: Home },
      { path: 'about', loadComponent: () => import('./Pages/about/about').then((m) => m.About) },
    ],
  },
  {
    // full-screen design with its own header/footer, so it lives outside PublicLayout
    path: 'login',
    loadComponent: () => import('./Pages/login/login').then((m) => m.Login),
  },
  {
    path: 'change-password',
    loadComponent: () =>
      import('./Pages/change-password/change-password').then((m) => m.ChangePassword),
  },
  {
  path: 'profile',
  loadComponent: () => import('./Pages/admin/profile/profile').then((m) => m.Profile),
  },
  {
    path: 'admin',
    loadChildren: () => import('./Pages/admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: 'track/:token',
    loadComponent: () => import('./Pages/track-trip/track-trip').then((m) => m.TrackTrip),
  },
  {
  path: 'my-trips',
  loadComponent: () => import('./Pages/my-trip/my-trip').then((m) => m.MyTrips),
  },
];
