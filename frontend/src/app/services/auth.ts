import { Injectable, inject, signal, isDevMode } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';



//estos interfaces estan diseñadas igual q el backend 
//Evita errores de tipeo en los formularios y te da autocompletado en todo el código.

export interface Usuario {
    _id: string;
    nombre: string;
    apellido: string;
    correo: string;
    nombreUsuario: string;
    fechaNacimiento: string;
    descripcion?: string;
    fotoPerfil?: string;
    perfil: 'usuario' | 'administrador';
    createdAt?: string;
}

export interface RegistroData {
    nombre: string;
    apellido: string;
    correo: string;
    nombreUsuario: string;
    contrasena: string;
    repetirContrasena: string;
    fechaNacimiento: string;
    descripcion?: string;
    fotoPerfil?: string;
    perfil?: 'usuario' | 'administrador';
}

export interface LoginData {
    identificador: string;
    contrasena: string;
}

@Injectable({
    providedIn: 'root',
})

export class AuthService {

    //HttpClient:Es el motor de Angular para disparar peticiones HTTP (GET, POST) hacia nuestra API
    private readonly http = inject(HttpClient);

    //Router:Permite cambiar de pantalla por código (por ejemplo, mandar al usuario a /login cuando hace logout).
    private readonly router = inject(Router);

    // URL del backend (en desarrollo local usa localhost:3000, en producción Vercel usa Render)
    private readonly API_URL = isDevMode()
        ? 'http://localhost:3000/auth'
        : 'https://chatflow-backend-v50h.onrender.com/auth';

    // Signal con el estado del usuario logueado
    //Es el principal,cualquier componente que consulte authService.usuarioActual() (la barra de navegación, la pantalla de perfil, etc.) se va a actualizar automáticamente
    //en la pantalla en cuanto este signal cambie de valor, sin necesidad de andar haciendo subscribe manuales.
    readonly usuarioActual = signal<Usuario | null>(this.obtenerSesionInicial());

    // REGISTRO: envía los datos y actualiza la sesión
    registro(datos: RegistroData): Observable<Usuario> {
        return this.http.post<Usuario>(`${this.API_URL}/registro`, datos).pipe(
            //TAP:sirve para ejecutar un "efecto secundario" sin modificar la respuesta.
            //ej:si da ok -> se guarda en el local

            //ACA ES DONDE VUELVE LA RESPUESTA
            tap((usuario) => this.guardarSesion(usuario))
        );
    }

    // Login: envía identificador y clave, y guarda sesión si es exitoso
    login(datos: LoginData): Observable<Usuario> {
        return this.http.post<Usuario>(`${this.API_URL}/login`, datos).pipe(

            //ACA ES DONDE VUELVE LA RESPUESTA
            tap((usuario) => this.guardarSesion(usuario))
        );
    }

    // Cierra la sesión y redirige al login
    //borra el registro de localStorage, pone el signal en null (haciendo que el Navbar vuelva a mostrar los botones de login) y redirige a la pantalla /login.
    logout(): void {
        localStorage.removeItem('usuario_red_social');
        this.usuarioActual.set(null);
        this.router.navigate(['/login']);
    }

    // Guarda en localStorage y actualiza el signal
    //Convierte el objeto a texto con JSON.stringify(), lo guarda en el almacenamiento del navegador (localStorage) y actualiza el signal con this.usuarioActual.set(usuario).
    private guardarSesion(usuario: Usuario): void {
        localStorage.setItem('usuario_red_social', JSON.stringify(usuario));
        this.usuarioActual.set(usuario);
    }

    // Lee localStorage al iniciar la app
    //Lee el texto guardado y lo parsea con JSON.parse(). Lo envuelve en un try/catch por seguridad, para que si alguien modificó el almacenamiento del navegador la app no se rompa y simplemente arranque en null.
    private obtenerSesionInicial(): Usuario | null {
        const raw = localStorage.getItem('usuario_red_social');
        if (!raw) return null;
        try {
            return JSON.parse(raw) as Usuario;
        } catch {
            return null;
        }
    }
}