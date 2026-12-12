import { Routes } from '@angular/router';
import { PublicLayout } from './Layout/public-layout/public-layout';
import { Home } from './Pages/home/home';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout, // load the pages layout once and apply its all styles across the app except for admin.
    children: [
      { path: '', component: Home },
      { path: 'about', loadComponent: () => import('./Pages/about/about').then((m) => m.About) },
    ],
  },
];
