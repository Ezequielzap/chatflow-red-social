import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

//Este Guard protege las pantallas del Dashboard para que ningún usuario común pueda entrar tipeando la URL:

export const adminGuard: CanActivateFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const usuario = authService.usuarioActual();

  // Si existe usuario y su rol es administrador, permite el paso
  if (usuario && usuario.perfil === 'administrador') {
    return true;
  }

  // Si no es administrador, redirige al muro de publicaciones y frena la navegación
  router.navigate(['/publicaciones']);
  return false;
};