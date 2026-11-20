import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = () => {
    
  const authService = inject(AuthService);
  const router = inject(Router);

  // Verificamos si existe usuario logueado y token en el almacenamiento
  const usuario = authService.usuarioActual();
  const token = authService.obtenerToken();

  if (usuario && token) {
    return true; // Usuario autenticado: permite el acceso a la ruta
  }

  // Si no está autenticado, bloquea la navegación y redirige al login
  router.navigate(['/login']);
  return false;
};