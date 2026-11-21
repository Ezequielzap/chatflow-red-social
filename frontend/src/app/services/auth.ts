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
    activo?: boolean; // <-- Agregado para el Sprint 4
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

export interface AuthResponse {
    usuario: Usuario;
    token: string;
}

@Injectable({
    providedIn: 'root',
})

export class AuthService {

    constructor() {
        if (this.usuarioActual() && this.obtenerToken()) {
            this.iniciarTemporizadorSesion();
        }
    }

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


    // Estados del Modal de Sesión 
    readonly modalSesionVisible = signal(false);
    readonly tiempoRestanteTexto = signal('05:00');

    // Referencias a los temporizadores nativos de JavaScript
    private timerAviso: any = null;
    private timerCuentaRegresiva: any = null;
    private segundosRestantes = 300; // 5 minutos = 300 segundos


    // REGISTRO: envía los datos y actualiza la sesión con el token
    registro(datos: RegistroData): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(`${this.API_URL}/registro`, datos).pipe(
            tap((res) => this.guardarSesion(res))
        );
    }
    // Login: envía identificador y clave, y guarda sesión con el token si es exitoso
    login(datos: LoginData): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(`${this.API_URL}/login`, datos).pipe(
            tap((res) => this.guardarSesion(res))
        );
    }

    // Cierra la sesión y redirige al login
    //borra el registro de localStorage, pone el signal en null (haciendo que el Navbar vuelva a mostrar los botones de login) y redirige a la pantalla /login.
    //agregá la limpieza de la clave del token
    logout(): void {
        localStorage.removeItem('usuario_red_social');
        localStorage.removeItem('token_red_social');
        this.usuarioActual.set(null);
        this.router.navigate(['/login']);
        this.detenerTemporizadores()
    }

    // Guarda en localStorage y actualiza el signal
    //Convierte el objeto a texto con JSON.stringify(), lo guarda en el almacenamiento del navegador (localStorage) y actualiza el signal con this.usuarioActual.set(usuario).
    // Guarda en localStorage y actualiza el signal
    private guardarSesion(resp: AuthResponse): void {
        localStorage.setItem('usuario_red_social', JSON.stringify(resp.usuario));
        localStorage.setItem('token_red_social', resp.token);
        this.usuarioActual.set(resp.usuario);
        this.iniciarTemporizadorSesion();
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

    // Retorna el token JWT almacenado en el navegador
    obtenerToken(): string | null {
        return localStorage.getItem('token_red_social');
    }

    // Valida contra el backend si el token sigue vigente
    validarToken(token: string): Observable<{ usuario: Usuario }> {
        return this.http.post<{ usuario: Usuario }>(`${this.API_URL}/autorizar`, { token });
    }


    // Solicita un nuevo token por 15 minutos adicionales
    refrescarToken(): Observable<{ token: string }> {
        const tokenActual = this.obtenerToken();
        return this.http.post<{ token: string }>(`${this.API_URL}/refrescar`, { token: tokenActual }).pipe(
            tap((res) => {
                localStorage.setItem('token_red_social', res.token);
            })
        );
    }

    // Decodifica el payload del JWT para obtener el timestamp 'exp' en milisegundos
    private obtenerExpiraTokenMs(): number | null {
        const token = this.obtenerToken();
        if (!token) return null;
        try {
            const payloadBase64 = token.split('.')[1];
            // Decodifica Base64Url a texto JSON
            const payloadJson = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
            const payload = JSON.parse(payloadJson);
            return payload.exp ? payload.exp * 1000 : null;
        } catch {
            return null;
        }
    }
    
    // Inicia el reloj calculando el tiempo REAL desde el exp del JWT (no reinicia a 10 min con F5)
    iniciarTemporizadorSesion(): void {
        this.detenerTemporizadores();
        
        if (!this.usuarioActual() || !this.obtenerToken()) return;
        const expiraMs = this.obtenerExpiraTokenMs();
        // Si no se puede leer el exp, usamos 15 min de respaldo
        const tiempoRestanteTotalMs = expiraMs ? expiraMs - Date.now() : 15 * 60 * 1000;
        // 1. Si el token ya venció según la hora actual
        if (tiempoRestanteTotalMs <= 0) {
            this.logout();
            return;
        }
        const cincoMinutosMs = 5 * 60 * 1000;
        // 2. Si quedan menos de 5 minutos (ej: el usuario recargó con F5 cuando ya estaba por vencer)
        if (tiempoRestanteTotalMs <= cincoMinutosMs) {
            const segundos = Math.max(1, Math.floor(tiempoRestanteTotalMs / 1000));
            this.abrirModalSesion(segundos);
            return;
        }
        // 3. Si quedan más de 5 minutos, programamos el aviso para que aparezca exactamente a los 5 min antes del fin
        const tiempoHastaAvisoMs = tiempoRestanteTotalMs - cincoMinutosMs;
        this.timerAviso = setTimeout(() => {
            this.abrirModalSesion(300);
        }, tiempoHastaAvisoMs);
    }
    // Abre el modal e inicia la cuenta regresiva con los segundos exactos
    private abrirModalSesion(segundos: number = 300): void {
        this.segundosRestantes = segundos;
        this.actualizarTextoCuentaRegresiva();
        this.modalSesionVisible.set(true);
        if (this.timerCuentaRegresiva) clearInterval(this.timerCuentaRegresiva);
        this.timerCuentaRegresiva = setInterval(() => {
            this.segundosRestantes--;
            this.actualizarTextoCuentaRegresiva();
            // Si se agotan los segundos, el token expiró en el backend
            if (this.segundosRestantes <= 0) {
                this.detenerTemporizadores();
                this.modalSesionVisible.set(false);
                this.logout();
            }
        }, 1000);
    }

    private actualizarTextoCuentaRegresiva(): void {
        const min = Math.floor(this.segundosRestantes / 60);
        const seg = this.segundosRestantes % 60;
        const texto = `${min.toString().padStart(2, '0')}:${seg.toString().padStart(2, '0')}`;
        this.tiempoRestanteTexto.set(texto);
    }

    // Acción del botón "Extender Sesión" del modal
    extenderSesion(): void {
        this.refrescarToken().subscribe({
            next: () => {
                this.modalSesionVisible.set(false);
                this.detenerTemporizadores();
                this.iniciarTemporizadorSesion();
            },
            error: () => {
                this.logout();
            },
        });
    }

    // Acción del botón "Cerrar Sesión" del modal
    cerrarSesionDesdeModal(): void {
        this.modalSesionVisible.set(false);
        this.detenerTemporizadores();
        this.logout();
    }

    private detenerTemporizadores(): void {
        if (this.timerAviso) clearTimeout(this.timerAviso);
        if (this.timerCuentaRegresiva) clearInterval(this.timerCuentaRegresiva);
    }

    // Método auxiliar para pruebas y defensa oral: dispara el modal de inmediato sin esperar 10 min
    simularAvisoExpiracion(): void {
        this.abrirModalSesion();
    }

}