import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PublicacionesService, Publicacion } from '../../services/publicaciones';
import { AuthService } from '../../services/auth';
import { PublicacionCard } from '../../components/publicaciones-card/publicaciones-card';
import { Modal } from '../../components/modal/modal';

@Component({
  selector: 'app-publicaciones',
  imports: [FormsModule, RouterLink, PublicacionCard, Modal],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.css',
})

export class Publicaciones implements OnInit {

  // Servicios inyectados
  protected readonly publicacionesService = inject(PublicacionesService);
  protected readonly authService = inject(AuthService);

  // Estados de datos

  //Es la Signal que almacena la lista de posteos que trajimos de MongoDB.
  readonly publicaciones = signal<Publicacion[]>([]);

  //Guarda el número total de posteos activos que hay en toda la base de datos
  readonly totalPublicaciones = signal<number>(0);


  readonly cargando = signal<boolean>(false);

  // Paginación y orden
  readonly limite = 6;

  readonly offset = signal<number>(0);
  //el orden segun la fecha o los likes
  readonly orden = signal<'fecha' | 'likes'>('fecha');

  // Cálculos de página actual y total
  readonly paginaActual = computed(() => Math.floor(this.offset() / this.limite) + 1);
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.totalPublicaciones() / this.limite)));


  // Formulario de nueva publicación
  nuevoTitulo = '';
  nuevaDescripcion = '';
  archivoSeleccionado: File | null = null;
  readonly imagenPreview = signal<string>('');
  readonly guardando = signal<boolean>(false);

  // Captura el archivo del input file, valida tamaño (máx 5 MB) y genera previsualización
  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    if (file.size > 5 * 1024 * 1024) {
      this.mostrarAviso('Archivo muy pesado', 'La imagen no puede superar los 5 MB.', 'error');
      input.value = '';
      return;
    }

    this.archivoSeleccionado = file;

    const reader = new FileReader();
    reader.onload = () => {
      this.imagenPreview.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  // Quitar la imagen seleccionada antes de publicar
  quitarImagen(): void {
    this.archivoSeleccionado = null;
    this.imagenPreview.set('');
  }

  // Modal de aviso estándar
  readonly modalVisible = signal<boolean>(false);
  readonly modalTitulo = signal<string>('Aviso');
  readonly modalMensaje = signal<string>('');
  readonly modalTipo = signal<'error' | 'exito' | 'info'>('info');

  // Confirmación de eliminación
  readonly modalConfirmarEliminar = signal<boolean>(false);
  readonly postAEliminar = signal<Publicacion | null>(null);

  ngOnInit(): void {
    this.cargarPublicaciones();
  }


  // Carga las publicaciones desde la API de NestJS

  cargarPublicaciones(): void {
    this.cargando.set(true);
    //Llama al servicio publicacionesService | pasándole el límite, el offset y el orden actual
    this.publicacionesService
      .obtenerTodas(this.limite, this.offset(), this.orden())
      .subscribe({
        next: (res) => {
          //guarda los posteos en la Signal publicaciones y el total en totalPublicaciones
          this.publicaciones.set(res.publicaciones);
          this.totalPublicaciones.set(res.total);
          this.cargando.set(false);
        },
        error: () => {
          this.cargando.set(false);
          this.mostrarAviso('Error', 'No se pudieron cargar las publicaciones del muro.', 'error');
        },
      });
  }


  // Cambiar entre "Más recientes" y "Más populares"
  cambiarOrden(nuevoOrden: 'fecha' | 'likes'): void {
    if (this.orden() === nuevoOrden) return;
    this.orden.set(nuevoOrden);
    this.offset.set(0); // Vuelve a la primera página
    this.cargarPublicaciones();
  }

  // Controles de Paginación
  //simplemente aumentan o restan 6 al offset, vuelven a llamar a cargarPublicaciones()
  paginaSiguiente(): void {
    if (this.paginaActual() < this.totalPaginas()) {
      this.offset.update((actual) => actual + this.limite);
      this.cargarPublicaciones();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
  paginaAnterior(): void {
    if (this.paginaActual() > 1) {
      this.offset.update((actual) => Math.max(0, actual - this.limite));
      this.cargarPublicaciones();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // Crear nueva publicación

  crearPublicacion(): void {
    //Verifica que haya un usuario logueado en la sesión.
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      this.mostrarAviso('Acceso denegado', 'Debés iniciar sesión para publicar.', 'error');
      return;
    }

    const titulo = this.nuevoTitulo.trim();
    const descripcion = this.nuevaDescripcion.trim();
    
    //Valida que el título no esté vacío y no supere los 120 caracteres requeridos por la consigna.
    if (!titulo) {
      this.mostrarAviso('Título requerido', 'Por favor ingresá un título para tu publicación.', 'error');
      return;
    }
    if (titulo.length > 120) {
      this.mostrarAviso('Título muy largo', 'El título no puede superar los 120 caracteres.', 'error');
      return;
    }
    
    //Valida que la descripción no esté vacía.
    if (!descripcion) {
      this.mostrarAviso('Descripción requerida', 'Por favor ingresá una descripción para tu publicación.', 'error');
      return;
    }

    this.guardando.set(true);

    // Empaquetamos en FormData para enviar texto y archivo en una sola petición multipart a Multer/Cloudinary
    const formData = new FormData();
    formData.append('titulo', titulo);
    formData.append('descripcion', descripcion);
    formData.append('autor', usuario._id);

    if (this.archivoSeleccionado) {
      formData.append('imagen', this.archivoSeleccionado);
    }

    this.publicacionesService
      .crear(formData)
      .subscribe({
        next: () => {
          this.guardando.set(false);
          // Limpiar formulario
          this.nuevoTitulo = '';
          this.nuevaDescripcion = '';
          this.quitarImagen();
          // Volver a la primera página para ver el post recién creado
          this.offset.set(0);
          this.cargarPublicaciones();
          this.mostrarAviso('¡Publicado!', 'Tu publicación fue creada con éxito.', 'exito');
        },
        error: (err) => {
          this.guardando.set(false);
          const msg = err.error?.message || 'No se pudo crear la publicación.';
          this.mostrarAviso('Error al publicar', Array.isArray(msg) ? msg[0] : msg, 'error');
        },
      });
  }

  // Dar o quitar like
  onToggleLike(publicacionId: string): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      this.mostrarAviso('Aviso', 'Iniciá sesión para poder dar me gusta.', 'info');
      return;
    }

    const pubActual = this.publicaciones().find((p) => p._id === publicacionId);
    const yaDioLike = pubActual ? pubActual.likes.includes(usuario._id) : false;

    this.publicacionesService.toggleLike(publicacionId, usuario._id, yaDioLike).subscribe({
      next: (res) => {

        //si el like fue agregado o quitado
        //usamos .update() de Signals para buscar ese posteo exacto en la lista y 
        // sumarle o restarle el ID del usuario en el array de likes
        // Actualizamos localmente el arreglo para respuesta visual inmediata
        this.publicaciones.update((actuales) =>
          actuales.map((pub) => {
            if (pub._id !== publicacionId) return pub;
            let nuevosLikes = [...pub.likes];
            if (res.dioLike) {
              if (!nuevosLikes.includes(usuario._id)) nuevosLikes.push(usuario._id);
            } else {
              nuevosLikes = nuevosLikes.filter((id) => id !== usuario._id);
            }
            return { ...pub, likes: nuevosLikes };
          })
        );
      },
      error: () => {
        this.mostrarAviso('Error', 'No se pudo procesar tu me gusta.', 'error');
      },
    });
  }

  // Modal de confirmación para eliminar
  //guarda temporalmente la publicación y abre una ventanita de confirmación para que el usuario no borre un posteo por error.
  solicitarEliminar(pub: Publicacion): void {
    this.postAEliminar.set(pub);
    this.modalConfirmarEliminar.set(true);
  }

  cerrarModalEliminar(): void {
    this.postAEliminar.set(null);
    this.modalConfirmarEliminar.set(false);
  }
  //envía al backend el ID del post, el ID del usuario logueado y su rol de administrador. 
  // El backend ejecuta la baja lógica (activa: false), el modal se cierra y el post desaparece del muro.
  confirmarEliminar(): void {
    const pub = this.postAEliminar();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario) return;

    this.publicacionesService
      .eliminar(pub._id, usuario._id, usuario.perfil === 'administrador')
      .subscribe({
        next: () => {
          this.cerrarModalEliminar();
          this.cargarPublicaciones();
          this.mostrarAviso('Eliminado', 'La publicación fue eliminada correctamente.', 'exito');
        },
        error: (err) => {
          this.cerrarModalEliminar();
          const msg = err.error?.message || 'No se pudo eliminar la publicación.';
          this.mostrarAviso('Error', msg, 'error');
        },
      });
  }

  // Helper para modal estándar
  mostrarAviso(titulo: string, mensaje: string, tipo: 'error' | 'exito' | 'info'): void {
    this.modalTitulo.set(titulo);
    this.modalMensaje.set(mensaje);
    this.modalTipo.set(tipo);
    this.modalVisible.set(true);
  }

  cerrarAviso(): void {
    this.modalVisible.set(false);
  }
}