import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';

export const jwtInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const router = inject(Router);

  // Attach JWT token from localStorage to every outgoing request
  const token = localStorage.getItem('roomsplit_token');

  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
  } else {
    req = req.clone({
      setHeaders: { 'Content-Type': 'application/json' }
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Token expired or invalid → force logout
        localStorage.removeItem('roomsplit_token');
        localStorage.removeItem('roomsplit_user');
        router.navigate(['/auth/login']);
      }
      return throwError(() => error);
    })
  );
};
