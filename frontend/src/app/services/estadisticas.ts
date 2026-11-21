import { Injectable, inject, isDevMode } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface MetricaPublicacionesUsuario {
  usuarioId: string;
  nombreUsuario: string;
  nombreCompleto: string;
  total: number;
}

export interface MetricaComentariosFecha {
  fecha: string;
  total: number;
}

export interface MetricaComentariosPublicacion {
  publicacionId: string;
  titulo: string;
  total: number;
}

@Injectable({
  providedIn: 'root',
})
export class EstadisticasService {
  private readonly http = inject(HttpClient);

  private readonly API_URL = isDevMode()
    ? 'http://localhost:3000/estadisticas'
    : 'https://chatflow-backend-v50h.onrender.com/estadisticas';

  private armarParams(desde?: string, hasta?: string): HttpParams {
    let params = new HttpParams();
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return params;
  }

  // 1. Cantidad de publicaciones por usuario
  obtenerPublicacionesPorUsuario(desde?: string, hasta?: string): Observable<MetricaPublicacionesUsuario[]> {
    return this.http.get<MetricaPublicacionesUsuario[]>(`${this.API_URL}/publicaciones-por-usuario`, {
      params: this.armarParams(desde, hasta),
    });
  }

  // 2. Cantidad de comentarios totales a lo largo del tiempo
  obtenerComentariosTotales(desde?: string, hasta?: string): Observable<MetricaComentariosFecha[]> {
    return this.http.get<MetricaComentariosFecha[]>(`${this.API_URL}/comentarios-totales`, {
      params: this.armarParams(desde, hasta),
    });
  }

  // 3. Cantidad de comentarios por cada publicación
  obtenerComentariosPorPublicacion(desde?: string, hasta?: string): Observable<MetricaComentariosPublicacion[]> {
    return this.http.get<MetricaComentariosPublicacion[]>(`${this.API_URL}/comentarios-por-publicacion`, {
      params: this.armarParams(desde, hasta),
    });
  }
}