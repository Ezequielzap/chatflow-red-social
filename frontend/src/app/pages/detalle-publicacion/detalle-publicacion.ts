import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { PublicacionesService, Publicacion, ComentarioPublicacion } from '../../services/publicaciones';
import { AuthService } from '../../services/auth';
import { Modal } from '../../components/modal/modal';
// =====================================================================================
// COMPONENTE: DETALLE DE PUBLICACIÓN Y COMENTARIOS (Sprint 3)
// Permite ver una publicación en grande, escribir comentarios, paginarlos con "Cargar más"
// y editar comentarios propios mostrando la etiqueta (editado).
// =====================================================================================
@Component({
  selector: 'app-detalle-publicacion',
  imports: [FormsModule, RouterLink, DatePipe, Modal],
  templateUrl: './detalle-publicacion.html',
  styleUrl: './detalle-publicacion.css',
})
export class DetallePublicacion implements OnInit {

  // -----------------------------------------------------------------------------------
  // 1. SERVICIOS INYECTADOS
  // -----------------------------------------------------------------------------------
  // ActivatedRoute: Permite leer el ID que viene en la ruta (/publicaciones/:id)
  private readonly route = inject(ActivatedRoute);
  // Router: Permite navegar de regreso al muro si el posteo no existe o al tocar "Volver"
  private readonly router = inject(Router);
  // PublicacionesService: Puente HTTP hacia los endpoints de NestJS (publicaciones y comentarios)
  protected readonly publicacionesService = inject(PublicacionesService);
  // AuthService: Provee la información del usuario conectado en sesión (ID, nombre, rol)
  protected readonly authService = inject(AuthService);
 
  // -----------------------------------------------------------------------------------
  // 2. ESTADOS REACTIVOS (Publicación individual)
  // -----------------------------------------------------------------------------------
  // Almacena el posteo completo traído de MongoDB Atlas (título, descripción, foto, autor, likes)
  readonly publicacion = signal<Publicacion | null>(null);
  // Controla el spinner de carga inicial de la pantalla
  readonly cargando = signal<boolean>(true);
 
  // -----------------------------------------------------------------------------------
  // 3. ESTADOS DE COMENTARIOS Y PAGINACIÓN ("Cargar más")
  // -----------------------------------------------------------------------------------
  // Arreglo con la lista de comentarios que se muestran actualmente en pantalla
  readonly comentarios = signal<ComentarioPublicacion[]>([]);
  // Cantidad total de comentarios que tiene la publicación en la base de datos
  readonly totalComentarios = signal<number>(0);
  // Límite de comentarios por tanda: la consigna pide una primera carga limitada (5 comentarios)
  readonly limiteComentarios = 5;
  // Offset: desplazamiento actual para pedir la siguiente tanda a MongoDB
  readonly offsetComentarios = signal<number>(0);
  // Indica si se están descargando más comentarios al tocar el botón "Cargar más"
  readonly cargandoMas = signal<boolean>(false);
 
  // -----------------------------------------------------------------------------------
  // 4. ESTADO PARA CREAR UN NUEVO COMENTARIO
  // -----------------------------------------------------------------------------------
  // Texto bidireccional enlazado con [(ngModel)] a la caja para escribir un comentario
  nuevoComentarioTexto = '';
  // Deshabilita el botón "Comentar" mientras se envía la petición HTTP para evitar duplicados
  readonly enviandoComentario = signal<boolean>(false);
  
  // -----------------------------------------------------------------------------------
  // 5. ESTADO PARA EDICIÓN DE COMENTARIO PROPIO
  // -----------------------------------------------------------------------------------
  // Guarda el ID del comentario que se está editando (si es null, ninguno está en edición)
  readonly comentarioEnEdicionId = signal<string | null>(null);
  // Texto temporal que el usuario modifica en el área de texto de edición
  textoEdicion = '';
  // Deshabilita el botón "Guardar" mientras se procesa la edición en el backend
  readonly guardandoEdicion = signal<boolean>(false);
  
  
  // -----------------------------------------------------------------------------------
  // 6. ESTADOS DEL MODAL (Feedback visual sin usar alert())
  // -----------------------------------------------------------------------------------
  readonly modalVisible = signal(false);
  readonly modalTitulo = signal('');
  readonly modalMensaje = signal('');
  readonly modalTipo = signal<'exito' | 'error' | 'info'>('info');
  // -----------------------------------------------------------------------------------
  // 7. CICLO DE VIDA (ngOnInit)
  // -----------------------------------------------------------------------------------
  ngOnInit(): void {
    // 1. Extrae el parámetro :id de la URL activa (/publicaciones/:id)
    const id = this.route.snapshot.paramMap.get('id');
    // 2. Si no hay ID o la URL es inválida, redirige de inmediato al muro
    if (!id) {
      this.router.navigate(['/publicaciones']);
      return;
    }
    // 3. Dispara la carga de la publicación y la primera tanda de 5 comentarios
    this.cargarPublicacion(id);
    this.cargarComentarios(id, 0);
  }
  // -----------------------------------------------------------------------------------
  // 8. CARGA DE LA PUBLICACIÓN COMPLETA
  // -----------------------------------------------------------------------------------
  // Llama a GET /publicaciones/:id para traer la publicación con su autor y foto en grande
  cargarPublicacion(id: string): void {
    this.cargando.set(true);
    this.publicacionesService.obtenerPorId(id).subscribe({
      next: (pub) => {
        this.publicacion.set(pub);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.mostrarAviso('Error', 'No se pudo cargar la publicación o fue dada de baja.', 'error');
      },
    });
  }
  // -----------------------------------------------------------------------------------
  // 9. CARGA Y PAGINACIÓN DE COMENTARIOS ("Cargar más")
  // -----------------------------------------------------------------------------------
  // "En la primera carga debe llegar una cantidad limitada,
  // dónde sólo si el usuario presiona 'cargar más' se seguirán trayendo sin dejar de mostrar los anteriores".
  cargarComentarios(id: string, offset: number): void {
    if (offset > 0) this.cargandoMas.set(true);
    this.publicacionesService.obtenerComentarios(id, this.limiteComentarios, offset).subscribe({
      next: (res) => {
        if (offset === 0) {
          // Primera carga: muestra los primeros 5 comentarios
          this.comentarios.set(res.comentarios);
        } else {
          // Cargas siguientes: deduplica por _id para no repetir si hubo actividad en el medio
          this.comentarios.update((anteriores) => {
            const idsExistentes = new Set(anteriores.map((c) => c._id));
            const nuevosSinRepetir = res.comentarios.filter((c) => !idsExistentes.has(c._id));
            return [...anteriores, ...nuevosSinRepetir];
          });
        }
        this.totalComentarios.set(res.total);
        this.offsetComentarios.set(offset);
        this.cargandoMas.set(false);
      },
      error: () => {
        this.cargandoMas.set(false);
      },
    });
  }
  // Se ejecuta al hacer clic en el botón "Cargar más comentarios"
  onCargarMas(): void {
    const pub = this.publicacion();
    if (!pub) return;
    // Usa la cantidad exacta de comentarios actualmente cargados como offset
    const nuevoOffset = this.comentarios().length;
    this.cargarComentarios(pub._id, nuevoOffset);
  }


  // -----------------------------------------------------------------------------------
  // 10. AGREGAR NUEVO COMENTARIO
  // -----------------------------------------------------------------------------------
  // Por POST agrega un comentario a una publicación junto con el usuario que lo realizó y la fecha"
  onAgregarComentario(): void {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();
    // 1. Verifica que haya un usuario conectado
    if (!usuario) {
      this.mostrarAviso('Aviso', 'Iniciá sesión para poder comentar.', 'info');
      return;
    }
    // 2. Verifica que el comentario no sean puros espacios vacíos
    const texto = this.nuevoComentarioTexto.trim();
    if (!texto) return;
    this.enviandoComentario.set(true);
    // 3. Envía la petición POST /publicaciones/:id/comentarios al backend
    this.publicacionesService.agregarComentario(pub!._id, usuario._id, texto).subscribe({
      next: (comentarioCreado) => {
        // Inserta el nuevo comentario arriba de la lista en tiempo real sin recargar la pantalla
        this.comentarios.update((actuales) => [comentarioCreado, ...actuales]);
        // Incrementa el contador total de comentarios
        this.totalComentarios.update((t) => t + 1);
        // Limpia el área de texto
        this.nuevoComentarioTexto = '';
        this.enviandoComentario.set(false);
      },
      error: (err) => {
        this.enviandoComentario.set(false);
        const msg = err.error?.message || 'No se pudo enviar el comentario.';
        this.mostrarAviso('Error', Array.isArray(msg) ? msg[0] : msg, 'error');
      },
    });
  }


  // -----------------------------------------------------------------------------------
  // 11. EDICIÓN DE COMENTARIO PROPIO
  // -----------------------------------------------------------------------------------
  // Cumple con la consigna: "El usuario que escribió un comentario debe poder editarlo.
  // Un comentario editado debe anunciar que fue editado".
  // Pasa el comentario a modo edición y carga su texto actual en la caja de edición
  iniciarEdicion(c: ComentarioPublicacion): void {
    this.comentarioEnEdicionId.set(c._id || null);
    this.textoEdicion = c.mensaje;
  }
  // Cancela la edición y vuelve a mostrar el comentario como texto plano sin guardar
  cancelarEdicion(): void {
    this.comentarioEnEdicionId.set(null);
    this.textoEdicion = '';
  }
  // Guarda la edición enviando la petición PUT al backend
  onGuardarEdicion(comentarioId: string): void {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario) return;
    const texto = this.textoEdicion.trim();
    if (!texto) return;
    this.guardandoEdicion.set(true);
    // Envía PUT /publicaciones/:id/comentarios/:comentarioId
    this.publicacionesService
      .editarComentario(pub._id, comentarioId, usuario._id, texto)
      .subscribe({
        next: (comentarioEditado) => {
          // Actualiza el comentario en la lista local: nuevo texto y modificado: true
          this.comentarios.update((actuales) =>
            actuales.map((c) =>
              c._id === comentarioId
                ? { ...c, mensaje: comentarioEditado.mensaje, modificado: true }
                : c
            )
          );
          this.guardandoEdicion.set(false);
          this.cancelarEdicion();
        },
        error: (err) => {
          this.guardandoEdicion.set(false);
          const msg = err.error?.message || 'No se pudo editar el comentario.';
          this.mostrarAviso('Error', Array.isArray(msg) ? msg[0] : msg, 'error');
        },
      });
  }


  // -----------------------------------------------------------------------------------
  // 12. CONTROL DE AUTORÍA Y LIKES
  // -----------------------------------------------------------------------------------
  // Comprueba si el comentario fue escrito por el usuario logueado para mostrar el botón "Editar"
  esMiComentario(c: ComentarioPublicacion): boolean {
    const user = this.authService.usuarioActual();
    if (!user) return false;
    const autorId = typeof c.usuario === 'object' && c.usuario?._id ? c.usuario._id : c.usuario;
    return autorId === user._id;
  }
  // Permite dar o quitar "Me gusta" desde esta vista en grande
  onToggleLike(): void {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario) return;
    const yaDioLike = pub.likes.includes(usuario._id);
    this.publicacionesService.toggleLike(pub._id, usuario._id, yaDioLike).subscribe({
      next: (res) => {
        let nuevosLikes = [...pub.likes];
        if (res.dioLike) {
          if (!nuevosLikes.includes(usuario._id)) nuevosLikes.push(usuario._id);
        } else {
          nuevosLikes = nuevosLikes.filter((id) => id !== usuario._id);
        }
        this.publicacion.set({ ...pub, likes: nuevosLikes });
      },
    });
  }
  // Comprueba si el usuario logueado ya le dio like al post para pintar el corazón de rojo
  dioLike(): boolean {
    const pub = this.publicacion();
    const user = this.authService.usuarioActual();
    if (!pub || !user) return false;
    return pub.likes.includes(user._id);
  }

  // -----------------------------------------------------------------------------------
  // 13. GESTIÓN DEL MODAL
  // -----------------------------------------------------------------------------------
  mostrarAviso(titulo: string, mensaje: string, tipo: 'exito' | 'error' | 'info'): void {
    this.modalTitulo.set(titulo);
    this.modalMensaje.set(mensaje);
    this.modalTipo.set(tipo);
    this.modalVisible.set(true);
  }
  cerrarModal(): void {
    this.modalVisible.set(false);
    if (this.modalTipo() === 'error' && !this.publicacion()) {
      this.router.navigate(['/publicaciones']);
    }
  }
}