import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { Modal } from '../../components/modal/modal';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, Modal],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  // AuthService: El servicio que construimos antes, que se encarga de hablar con NestJS y guardar la sesión.
  private readonly authService = inject(AuthService);
  // Router: Permite cambiar de pantalla (redirigir al usuario) una vez que el login es exitoso.
  private readonly router = inject(Router);

  constructor() {
    // Si el usuario ya tiene sesión iniciada, lo redirige directo a las publicaciones
    if (this.authService.usuarioActual()) {
      this.router.navigate(['/publicaciones']);
    }
  }

  // Variables vinculadas al formulario con [(ngModel)] (estilo CineFlow)
  identificador = '';
  contrasena = '';

  // Estados visuales con Signals
  readonly cargando = signal(false);

  // Estados del Modal (sin alert)
  readonly modalVisible = signal(false);
  readonly modalTitulo = signal('Aviso');
  readonly modalMensaje = signal('');
  readonly modalTipo = signal<'error' | 'exito' | 'info'>('info');

  // Este método se dispara cuando el usuario envía el formulario
  onSubmit(): void {
    // 1. Chequeo de campos obligatorios
    if (!this.identificador.trim() || !this.contrasena) {
      this.mostrarModal(
        'Datos incompletos',
        'Por favor completá tu correo o usuario y tu contraseña.',
        'error'
      );
      return;
    }

    // 2. Validar contraseña: mínimo 8 caracteres, una mayúscula y un número
    const tieneMayuscula = /[A-Z]/.test(this.contrasena);
    const tieneNumero = /\d/.test(this.contrasena);

    if (this.contrasena.length < 8 || !tieneMayuscula || !tieneNumero) {
      this.mostrarModal(
        'Contraseña inválida',
        'La contraseña debe tener mínimo 8 caracteres, una mayúscula y un número.',
        'error'
      );
      return;
    }

    // DISPARO DE LA PETICION HTTP
    // El texto cambia de "Ingresar" a "Iniciando sesión...".
    this.cargando.set(true);

    // Sin el subscribe la petición HTTP NUNCA sale del navegador hacia NestJS, con este se dispara la petición
    this.authService
      .login({
        identificador: this.identificador.trim(),
        contrasena: this.contrasena,
      })
      .subscribe({
        // El camino del éxito (HTTP 200 OK)
        next: () => {
          this.cargando.set(false);
          this.router.navigate(['/publicaciones']);
        },

        // SI FALLA
        // Atrapa el mensaje que envió el backend y abre nuestro Modal con borde rojo avisándole al usuario sin congelar la pantalla.
        error: (err) => {
          this.cargando.set(false);
          const mensajeServidor = err.error?.message || 'Error al iniciar sesión. Verificá tus credenciales.';
          this.mostrarModal('Error de autenticación', mensajeServidor, 'error');
        },
      });
  }

  // Son funciones auxiliares que actualizan los signals del modal para abrirlo o cerrarlo limpiamente.
  mostrarModal(titulo: string, mensaje: string, tipo: 'error' | 'exito' | 'info'): void {
    this.modalTitulo.set(titulo);
    this.modalMensaje.set(mensaje);
    this.modalTipo.set(tipo);
    this.modalVisible.set(true);
  }

  cerrarModal(): void {
    this.modalVisible.set(false);
  }
}
