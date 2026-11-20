import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Registro } from './pages/registro/registro';
import { Publicaciones } from './pages/publicaciones/publicaciones';
import { MiPerfil } from './pages/mi-perfil/mi-perfil';
import { DetallePublicacion } from './pages/detalle-publicacion/detalle-publicacion';
import { Cargando } from './pages/cargando/cargando';
import { authGuard } from './guards/auth.guard'; 

export const routes: Routes = [
    { path: '', component: Cargando },
    { path: 'cargando', component: Cargando },
    { path: 'login', component: Login },
    { path: 'registro', component: Registro },
    // Rutas privadas protegidas:
    { path: 'publicaciones', component: Publicaciones, canActivate: [authGuard] },
    { path: 'publicaciones/:id', component: DetallePublicacion, canActivate: [authGuard] },
    { path: 'mi-perfil', component: MiPerfil, canActivate: [authGuard] },
    { path: '**', redirectTo: '' },
];