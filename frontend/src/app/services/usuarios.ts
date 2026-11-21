import { Injectable, inject, isDevMode } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Usuario } from './auth';

//Se encargará de conectar las pantallas de Angular con los endpoints de NestJS 
//(GET /usuarios, POST /usuarios, DELETE /usuarios/:id y POST /usuarios/:id/habilitar):

export interface CrearUsuarioAdminData {
    nombre: string;
    apellido: string;
    correo: string;
    nombreUsuario: string;
    contrasena: string;
    fechaNacimiento: string;
    descripcion?: string;
    fotoPerfil?: string;
    perfil: 'usuario' | 'administrador';
}

@Injectable({providedIn: 'root',})
export class UsuariosService {
    private readonly http = inject(HttpClient);

    private readonly API_URL = isDevMode()
        ? 'http://localhost:3000/usuarios'
        : 'https://chatflow-backend-v50h.onrender.com/usuarios';


    // 1. Obtener la lista completa de usuarios
    obtenerTodos(): Observable<Usuario[]> {
        return this.http.get<Usuario[]>(this.API_URL);
    }

    // 2. Crear un nuevo usuario asignándole rol
    crearUsuarioAdmin(datos: CrearUsuarioAdminData): Observable<Usuario> {
        return this.http.post<Usuario>(this.API_URL, datos);
    }

    // 3. Baja lógica: deshabilitar usuario
    deshabilitar(id: string): Observable<Usuario> {
        return this.http.delete<Usuario>(`${this.API_URL}/${id}`);
    }

    // 4. Alta lógica: rehabilitar usuario
    habilitar(id: string): Observable<Usuario> {
        return this.http.post<Usuario>(`${this.API_URL}/${id}/habilitar`, {});
    }
}