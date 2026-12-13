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
    path: 'admin',
    loadChildren: () => import('./Pages/admin/admin.routes').then((m) => m.adminRoutes),
  },
];
