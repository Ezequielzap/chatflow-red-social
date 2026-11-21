import { Component, input, output, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Publicacion } from '../../services/publicaciones';
import { Usuario } from '../../services/auth';
import { RouterLink } from '@angular/router';
import { TiempoRelativoPipe } from '../../pipes/tiempo-relativo.pipe';
import { RecortarTextoPipe } from '../../pipes/recortar-texto.pipe';
import { ResaltarDirective } from '../../directives/resaltar.directive';
import { ImgFallbackDirective } from '../../directives/img-fallback.directive';

@Component({
    selector: 'app-publicaciones-card',
    imports: [       
        RouterLink,
        TiempoRelativoPipe,
        RecortarTextoPipe,
        ResaltarDirective,
        ImgFallbackDirective],
    templateUrl: './publicaciones-card.html',
    styleUrl: './publicaciones-card.css',
})

export class PublicacionCard {

    //Inputs reactivos
    publicacion = input.required<Publicacion>();
    usuarioActual = input<Usuario | null>(null);

    // Eventos hacia el componente padre
    //Cuando el usuario hace clic en el corazón, emite el _id de la publicación.
    toggleLike = output<string>();
    
    //Cuando el usuario hace clic en el tacho de basura
    // emite la publicación para que el padre abra el modal de confirmación y luego llame al servicio.
    eliminar = output<Publicacion>();


    // ¿El usuario logueado ya le dio like a este posteo?
    dioLike = computed(() => {
        //Se fija si hay un usuario conectado . Si no lo hay, devuelve false.
        const user = this.usuarioActual();

        if (!user) return false;
        //Si está, devuelve true (lo que hace que en el HTML el corazón se pinte de rojo)
        //si no está, devuelve false (corazón gris/vacío).
        return this.publicacion().likes.includes(user._id);
    });

    // ¿El usuario logueado tiene permiso para eliminar? (autor o admin)
    puedeEliminar = computed(() => {
        //Se fija si hay un usuario conectado 
        const user = this.usuarioActual();
        if (!user) return false;
        //si es el creador o admin puede eliminar la publicacion
        return this.publicacion().autor._id === user._id || user.perfil === 'administrador';
    });

    //METODOS DE CLICK QUE AVISAN AL PADRE
    onLikeClick(): void {
        this.toggleLike.emit(this.publicacion()._id);
    }

    onEliminarClick(): void {
        this.eliminar.emit(this.publicacion());
    }
}