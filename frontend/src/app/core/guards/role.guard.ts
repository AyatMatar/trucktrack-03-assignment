// this here we check the roles for every user..
import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/auth.models';

export const roleGuard =
  (allowed: UserRole[]): CanActivateFn =>
  () => {
    // the server has no localStorage so only the browser decides
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

    const auth = inject(AuthService);
    const router = inject(Router);

    const role = auth.getRole();
    // if not logged in or stale session without a role..
    if (!auth.getToken() || !role) return router.createUrlTree(['/login']);

    if (allowed.includes(role)) return true;

    // logged in but not allowed here: send each role to its own home
    return router.createUrlTree([role === 'Driver' ? '/my-trips' : '/admin']);
  };
