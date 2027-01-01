import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // the token is in the link, so only the browser can read it
  { path: 'reset-password', renderMode: RenderMode.Client },
  {
  path: 'admin/customers/:id',
  renderMode: RenderMode.Client,
},
  {
    path: 'track/:token',
    renderMode: RenderMode.Client,
  },
  { path: 'my-dashboard',
   renderMode: RenderMode.Client },
  { path: 'my-trips',
   renderMode: RenderMode.Client },
  {
    path: 'my-trips/:id',
    renderMode: RenderMode.Client,
  },

   { path: 'admin/live-map',
   renderMode: RenderMode.Client },

  {
    path: 'admin/trips/:id',
    renderMode: RenderMode.Client,
  },

  {
    path: 'admin/trips/:id/edit',
    renderMode: RenderMode.Client,
  },

  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
  
  { path: 'admin/alerts',
      
   renderMode: RenderMode.Client },

  
];
