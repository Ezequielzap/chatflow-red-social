import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { Modal } from '../../components/modal/modal';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink, Modal],
  templateUrl: './registro.html',
  styleUrl: './registro.css',
})
export class Registro {
  // AuthService (para mandarle los datos a NestJS) y Router (para navegar cuando termine)
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  constructor() {
    // Si el usuario ya tiene sesión iniciada, lo redirige directo a las publicaciones
    if (this.authService.usuarioActual()) {
      this.router.navigate(['/publicaciones']);
    }
  }

  // Variables vinculadas al formulario con [(ngModel)] (estilo CineFlow)
  nombre = '';
  apellido = '';
  correo = '';
  nombreUsuario = '';
  contrasena = '';
  repetirContrasena = '';
  fechaNacimiento = '';
  descripcion = '';
  perfil: 'usuario' | 'administrador' = 'usuario';

  // Imagen de perfil por defecto 
  readonly fotoPerfilPreview = signal<string>('https://cdn-icons-png.flaticon.com/512/847/847969.png');

  // Estados visuales con Signals
  readonly cargando = signal(false);

  // Estados del Modal (sin alert)
  readonly modalVisible = signal(false);
  readonly modalTitulo = signal('Aviso');
  readonly modalMensaje = signal('');
  readonly modalTipo = signal<'error' | 'exito' | 'info'>('info');

  // Captura el archivo del input file y genera la previsualización
  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files[0]) {
      const file = input.files[0];
      // Es una herramienta nativa del navegador que lee el archivo del disco de la máquina y lo convierte en una cadena de texto (formato Base64).
      const reader = new FileReader();
      reader.onload = () => {
        // La miniatura redonda en pantalla se actualiza en el acto para que el usuario vea su foto antes de enviar.
        this.fotoPerfilPreview.set(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit(): void {
    // Paso A: Chequear que los campos no estén vacíos ni mal formados
    if (
      !this.nombre.trim() ||
      !this.apellido.trim() ||
      !this.correo.trim() ||
      !this.nombreUsuario.trim() ||
      !this.contrasena ||
      !this.repetirContrasena ||
      !this.fechaNacimiento
    ) {
      this.mostrarModal(
        'Formulario incompleto',
        'Por favor completá todos los campos obligatorios.',
        'error'
      );
      return;
    }

    // Validar formato de correo básico
    //// Unifica la validación de correo con @IsEmail() del backend (exige usuario, dominio y extensión válida)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(this.correo.trim())) {
      this.mostrarModal(
        'Correo inválido',
        'El correo electrónico debe tener un formato válido (ejemplo@mail.com).',
        'error'
      );
      return;
    }

    // Validar contraseña: mínimo 8 caracteres, al menos 1 mayúscula y 1 número
    const tieneMayuscula = /[A-Z]/.test(this.contrasena);
    const tieneNumero = /\d/.test(this.contrasena);

    if (this.contrasena.length < 8 || !tieneMayuscula || !tieneNumero) {
      this.mostrarModal(
        'Contraseña insegura',
        'La contraseña debe tener al menos 8 caracteres, una mayúscula y un número.',
        'error'
      );
      return;
    }

    // Paso B: Validar que las dos contraseñas sean idénticas
    if (this.contrasena !== this.repetirContrasena) {
      this.mostrarModal('Error en contraseñas', 'Las contraseñas no coinciden.', 'error');
      return;
    }

    // Paso C: Disparar la petición HTTP a NestJS
    this.cargando.set(true);

    this.authService
      .registro({
        nombre: this.nombre.trim(),
        apellido: this.apellido.trim(),
        correo: this.correo.trim(),
        nombreUsuario: this.nombreUsuario.trim(),
        contrasena: this.contrasena,
        repetirContrasena: this.repetirContrasena,
        fechaNacimiento: this.fechaNacimiento,
        descripcion: this.descripcion.trim(),
        fotoPerfil: this.fotoPerfilPreview(),
        perfil: this.perfil,
      })
      .subscribe({
        // Manejo de Respuesta (next y error)
        // NestJS guardó el usuario en MongoDB Atlas y devolvió el código 201 (Created). tap guarda la sesión en localStorage y la app redirige a /publicaciones.
        next: () => {
          this.cargando.set(false);
          this.router.navigate(['/publicaciones']);
        },
        // Si el correo ya estaba registrado o el nombre de usuario ya estaba en uso (código 409 Conflict), NestJS devuelve el mensaje exacto. El bloque error lo atrapa y abre nuestro Modal avisándole: "El correo electrónico ya está registrado".
        error: (err) => {
          this.cargando.set(false);
          const mensajeServidor = err.error?.message || 'Error al procesar el registro.';
          this.mostrarModal('Error de registro', mensajeServidor, 'error');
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
