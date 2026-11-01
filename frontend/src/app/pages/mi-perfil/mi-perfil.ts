import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-mi-perfil',
  imports: [RouterLink],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.css',
})
export class MiPerfil {
  // Inyectamos el servicio para leer el signal del usuario en tiempo real
  protected readonly authService = inject(AuthService);
}
