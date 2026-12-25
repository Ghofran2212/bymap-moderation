import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const API = 'http://localhost:3000/api';
export const role = () => sessionStorage.getItem('role');

// Ajoute le token à chaque requête et renvoie au login s'il a expiré
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = sessionStorage.getItem('token');
  if (token) req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401) { sessionStorage.clear(); router.navigate(['/login']); }
    return throwError(() => e);
  }));
};

export const loggedIn: CanActivateFn = () => !!role() || inject(Router).parseUrl('/login');
export const adminOnly: CanActivateFn = () => role() === 'admin' || inject(Router).parseUrl('/');
