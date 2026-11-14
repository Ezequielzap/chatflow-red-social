import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-cargando',
  templateUrl: './cargando.html',
  styleUrl: './cargando.css',
})

export class Cargando implements OnInit {
    
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const token = this.authService.obtenerToken();

    // 1. Si no hay token guardado, redirige al login tras una breve pausa visual
    if (!token) {
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 500);
      return;
    }

    // 2. Si hay token, consultamos al backend si sigue vigente
    this.authService.validarToken(token).subscribe({
      next: (res) => {
        // Token vigente: actualizamos el usuario y vamos al muro de publicaciones
        this.authService.usuarioActual.set(res.usuario);
        setTimeout(() => {
          this.router.navigate(['/publicaciones']);
        }, 500);
      },
      error: () => {
        // Token vencido o adulterado: cerramos sesión y mandamos al login
        this.authService.logout();
      },
    });
  }
}