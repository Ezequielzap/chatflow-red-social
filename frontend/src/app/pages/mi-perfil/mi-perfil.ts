import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../services/auth';
import { PublicacionesService, Publicacion } from '../../services/publicaciones';
import { PublicacionCard } from '../../components/publicaciones-card/publicaciones-card';
import { Modal } from '../../components/modal/modal';

@Component({
  selector: 'app-mi-perfil',
  imports: [RouterLink, DatePipe, PublicacionCard, Modal],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.css',
})
export class MiPerfil implements OnInit {

  //Nos permite acceder a la Signal usuarioActual(). 
  //de aca lee el nombre, apellido, usuario, correo, fecha de nacimiento, rol, biografía y foto de perfil.
  protected readonly authService = inject(AuthService);

  //Nos da las funciones para hablar con el backend: traer las 3 publicaciones, dar/quitar me gusta y eliminar.
  protected readonly publicacionesService = inject(PublicacionesService);

  // Lista con las últimas 3 publicaciones del usuario

  //Guarda el arreglo con los 3 posteos más recientes de este usuario.
  readonly misPublicaciones = signal<Publicacion[]>([]);
  //Booleano para mostrar el spinner mientras viaja la consulta a la base de datos
  readonly cargandoPublicaciones = signal<boolean>(false);

  // Pestaña activa: 'publicaciones' o 'informacion'
  readonly pestanaActiva = signal<'publicaciones' | 'informacion'>('publicaciones');

  cambiarPestana(pestana: 'publicaciones' | 'informacion'): void {
    this.pestanaActiva.set(pestana);
  }

  // Modal para confirmar eliminación

  //manejan la confirmación previa si el usuario decide borrar uno de sus posteos desde su perfil.
  readonly modalConfirmarEliminar = signal<boolean>(false);
  readonly postAEliminar = signal<Publicacion | null>(null);

  // Modal de avisos estándar
  readonly modalVisible = signal<boolean>(false);
  readonly modalTitulo = signal<string>('Aviso');
  readonly modalMensaje = signal<string>('');
  readonly modalTipo = signal<'error' | 'exito' | 'info'>('info');

  //Apenas el componente se monta en pantalla, ejecuta automáticamente
  ngOnInit(): void {
    this.cargarMisPublicaciones();
  }


  // Trae las últimas 3 publicaciones del usuario logueado
  cargarMisPublicaciones(): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) return;

    this.cargandoPublicaciones.set(true);
    // limit = 3, offset = 0, orden = 'fecha', autorId = usuario._id
    this.publicacionesService
      .obtenerTodas(3, 0, 'fecha', usuario._id)
      .subscribe({
        next: (res) => {
          //trae únicamente las publicaciones creadas por él.
          this.misPublicaciones.set(res.publicaciones);
          //guarda los posteos en la Signal misPublicaciones y apaga el indicador de carga
          this.cargandoPublicaciones.set(false);
        },
        error: () => {
          this.cargandoPublicaciones.set(false);
        },
      });
  }

  // Dar o quitar like dentro del perfil
  onToggleLike(publicacionId: string): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) return;

    const pubActual = this.misPublicaciones().find((p) => p._id === publicacionId);
    const yaDioLike = pubActual ? pubActual.likes.includes(usuario._id) : false;

    //Si el usuario le da me gusta a uno de sus propios posteos desde su perfil
    //el evento se envía al backend y mediante .update() 
    //de Signals se actualiza la lista local al instante sin recargar la pantalla.
    this.publicacionesService.toggleLike(publicacionId, usuario._id, yaDioLike).subscribe({
      next: (res) => {
        this.misPublicaciones.update((actuales) =>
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
    });
  }


  // Modal de confirmación para eliminar
  solicitarEliminar(pub: Publicacion): void {
    //guarda la publicación en la Signal postAEliminar y abre el modal de confirmación.
    this.postAEliminar.set(pub);
    this.modalConfirmarEliminar.set(true);
  }

  cerrarModalEliminar(): void {
    this.postAEliminar.set(null);
    this.modalConfirmarEliminar.set(false);
  }

  confirmarEliminar(): void {
    //llama a publicacionesService.eliminar(...) con su ID.
    const pub = this.postAEliminar();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario) return;

    this.publicacionesService
      .eliminar(pub._id, usuario._id, usuario.perfil === 'administrador')
      .subscribe({
        next: () => {
          this.cerrarModalEliminar();
          this.cargarMisPublicaciones();
          this.mostrarAviso('Eliminado', 'La publicación fue eliminada correctamente.', 'exito');
        },
        error: (err) => {
          this.cerrarModalEliminar();
          const msg = err.error?.message || 'No se pudo eliminar la publicación.';
          this.mostrarAviso('Error', msg, 'error');
        },
      });
  }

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