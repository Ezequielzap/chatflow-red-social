import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-publicaciones',
  imports: [],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.css',
})
export class Publicaciones {
  // Leemos el signal del usuario para mostrar una bienvenida personalizada
  protected readonly authService = inject(AuthService);
}
