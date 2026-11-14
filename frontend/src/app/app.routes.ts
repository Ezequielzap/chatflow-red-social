import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Registro } from './pages/registro/registro';
import { Publicaciones } from './pages/publicaciones/publicaciones';
import { MiPerfil } from './pages/mi-perfil/mi-perfil';
import { DetallePublicacion } from './pages/detalle-publicacion/detalle-publicacion';
import { Cargando } from './pages/cargando/cargando';


export const routes: Routes = [
    { path: '', component: Cargando },
    { path: 'cargando', component: Cargando },
    { path: 'login', component: Login },
    { path: 'registro', component: Registro },
    { path: 'publicaciones', component: Publicaciones },
    { path: 'publicaciones/:id', component: DetallePublicacion },
    { path: 'mi-perfil', component: MiPerfil },
    { path: '**', redirectTo: '' },
];