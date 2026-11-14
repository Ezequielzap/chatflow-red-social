import { Injectable, inject, isDevMode } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';


//se encargará de ser el puente entre las pantallas de Angular y 
//los endpoints del backend en NestJS que dejamos listos ayer.

export interface AutorPublicacion {
    _id: string;
    nombre: string;
    apellido: string;
    nombreUsuario: string;
    fotoPerfil?: string;
}

export interface ComentarioPublicacion {
    _id?: string;
    usuario: {
        _id?: string;
        nombre?: string;
        apellido?: string;
        nombreUsuario?: string;
        fotoPerfil?: string;
    };
    mensaje: string;
    modificado?: boolean;
    createdAt?: string;
    fecha?: string;
}

export interface Publicacion {
    _id: string;
    titulo: string;
    descripcion: string;
    imagen?: string;
    autor: AutorPublicacion;
    likes: string[];
    comentarios?: ComentarioPublicacion[];
    activa: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface RespuestaPublicaciones {
    publicaciones: Publicacion[];
    total: number;
    limit: number;
    offset: number;
}

export interface CrearPublicacionData {
    titulo: string;
    descripcion: string;
    imagen?: string;
    autor: string;
}

export interface RespuestaLike {
    dioLike: boolean;
    totalLikes: number;
}

@Injectable({
    providedIn: 'root',
})
export class PublicacionesService {
    private readonly http = inject(HttpClient);


    // En local conecta a localhost:3000, en producción a Render
    private readonly API_URL = isDevMode()
        ? 'http://localhost:3000/publicaciones'
        : 'https://chatflow-backend-v50h.onrender.com/publicaciones';



    // 1. Obtener listado con paginación, orden y filtro opcional por autor
    obtenerTodas(
        limit: number = 10,
        offset: number = 0,
        orden: 'fecha' | 'likes' = 'fecha',
        autorId?: string,
    ): Observable<RespuestaPublicaciones> {
        //que es la clase de Angular que se encarga de armar la URL con los signos de pregunta y los ampersand de forma limpia y segura
        let params = new HttpParams()
            .set('limit', limit.toString())
            .set('offset', offset.toString())
            .set('orden', orden);

        //si le pasamos un ID de usuario, le agrega &autor=ID a la consulta. Esto nos permite usar la misma función para el Muro general (sin autor, trae todo) y para la pantalla "Mi Perfil" (con autor, trae únicamente los posteos de esa persona).
        if (autorId) {
            params = params.set('autor', autorId);
        }

        return this.http.get<RespuestaPublicaciones>(this.API_URL, { params });
    }

    
    // 2. Crear una nueva publicación (acepta JSON o FormData con archivo físico para Cloudinary)
    ////Envía un POST al backend | Devuelve un Observable con la publicación creada y guardada en MongoDB.
    crear(datos: CrearPublicacionData | FormData): Observable<Publicacion> {
        return this.http.post<Publicacion>(this.API_URL, datos);
    }

    
    // 3. Dar o quitar like
    //Llama al endpoint POST o DELETE /publicaciones/:id/like que programamos en NestJS. 
    // El backend se fija si el usuario ya le había dado like o no, lo agrega o lo quita de la base de datos, y nos avisa el nuevo estado.

    // 3.1 Dar me gusta (POST /publicaciones/:id/like)
    darLike(publicacionId: string, usuarioId: string): Observable<RespuestaLike> {
        return this.http.post<RespuestaLike>(
            `${this.API_URL}/${publicacionId}/like`,
            { usuarioId, usuario_id: usuarioId },
        );
    }

    // 3.2 Quitar me gusta (DELETE /publicaciones/:id/like)
    quitarLike(publicacionId: string, usuarioId: string): Observable<RespuestaLike> {
        return this.http.delete<RespuestaLike>(
            `${this.API_URL}/${publicacionId}/like`,
            { body: { usuarioId, usuario_id: usuarioId } },
        );
    }

    // 3.3 Toggle inteligente: deriva a darLike o quitarLike según el estado actual
    toggleLike(publicacionId: string, usuarioId: string, yaDioLike: boolean = false): Observable<RespuestaLike> {
        return yaDioLike
            ? this.quitarLike(publicacionId, usuarioId)
            : this.darLike(publicacionId, usuarioId);
    }


    // 4. Eliminar publicación (baja lógica)
    //Llama a DELETE /publicaciones/:id
    //el método .delete() permite pasar un objeto con { body: ... }. 
    // Le mandamos el identificador del usuario para que el backend busque su perfil en la base de datos
    // y compruebe en el servidor si es el autor o un administrador antes de autorizar la baja lógica.
    eliminar(publicacionId: string, usuarioId: string, _esAdmin: boolean = false): Observable<{ mensaje: string }> {
        return this.http.delete<{ mensaje: string }>(
            `${this.API_URL}/${publicacionId}`,
            { body: { usuarioId, usuario_id: usuarioId } },
        );
    }

        // 5. Obtener una publicación individual por ID (para verla en grande)
    obtenerPorId(id: string): Observable<Publicacion> {
        return this.http.get<Publicacion>(`${this.API_URL}/${id}`);
    }

    // 6. Agregar un nuevo comentario a una publicación
    agregarComentario(
        publicacionId: string,
        usuarioId: string,
        mensaje: string,
    ): Observable<ComentarioPublicacion> {
        return this.http.post<ComentarioPublicacion>(
            `${this.API_URL}/${publicacionId}/comentarios`,
            { usuarioId, mensaje },
        );
    }

    // 7. Listar comentarios paginados de una publicación (para el botón "Cargar más")
    obtenerComentarios(
        publicacionId: string,
        limit: number = 5,
        offset: number = 0,
    ): Observable<{ comentarios: ComentarioPublicacion[]; total: number; limit: number; offset: number }> {
        const params = new HttpParams()
            .set('limit', limit.toString())
            .set('offset', offset.toString());

        return this.http.get<{ comentarios: ComentarioPublicacion[]; total: number; limit: number; offset: number }>(
            `${this.API_URL}/${publicacionId}/comentarios`,
            { params },
        );
    }

    // 8. Editar un comentario propio (marca modificado: true)
    editarComentario(
        publicacionId: string,
        comentarioId: string,
        usuarioId: string,
        mensaje: string,
    ): Observable<ComentarioPublicacion> {
        return this.http.put<ComentarioPublicacion>(
            `${this.API_URL}/${publicacionId}/comentarios/${comentarioId}`,
            { usuarioId, mensaje },
        );
    }

}
