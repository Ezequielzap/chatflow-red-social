import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';

//UN INTERCEPTOR se ubica en el medio de cada petición HTTP que hace la aplicación hacia el exterior
//1-Adjuntar el Token automáticamente:el interceptor clona la petición y le estampa: Authorization: Bearer <token>

//2-Manejar errores 401 de forma global::Si el backend responde con un 401 Unauthorized (porque el token venció o fue adulterado), el interceptor lo atrapa, ejecuta authService.logout(), limpia el almacenamiento y manda al usuario a /login inmediatamente.

export const authInterceptor: HttpInterceptorFn = (req, next) => {

    const authService = inject(AuthService);
    const token = authService.obtenerToken();

    // 1. Si existe un token guardado, clonamos la petición y le adjuntamos el encabezado Authorization
    let peticion = req;
    if (token) {
        peticion = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`,
            },
        });
    }

    // 2. Procesamos la petición y capturamos globalmente posibles respuestas 401 (Unauthorized)
    return next(peticion).pipe(
        catchError((error: HttpErrorResponse) => {
            // Si el backend devuelve 401 (token vencido o manipulado), cerramos sesión automáticamente
            // Excluimos las rutas de login y registro para que no interfiera cuando el usuario escribe mal su clave
            const esLoginORegistro = req.url.includes('/auth/login') || req.url.includes('/auth/registro');

            if (error.status === 401 && !esLoginORegistro) {
                authService.logout();
            }

            return throwError(() => error);
        }),
    );
};