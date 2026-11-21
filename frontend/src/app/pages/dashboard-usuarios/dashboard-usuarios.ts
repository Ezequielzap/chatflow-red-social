import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { UsuariosService, CrearUsuarioAdminData } from '../../services/usuarios';
import { AuthService, Usuario } from '../../services/auth';
import { Modal } from '../../components/modal/modal';
import { RolBadgePipe } from '../../pipes/rol-badge.pipe';
import { ImgFallbackDirective } from '../../directives/img-fallback.directive';
import { SoloAdminDirective } from '../../directives/solo-admin.directive';

@Component({
    selector: 'app-dashboard-usuarios',
    imports: [        
        FormsModule,
        Modal,
        RolBadgePipe,
        ImgFallbackDirective,
        SoloAdminDirective],
    templateUrl: './dashboard-usuarios.html',
    styleUrl: './dashboard-usuarios.css',
})
export class DashboardUsuarios implements OnInit {
    //para llamar a los endpoints de administración (/usuarios)
    private readonly usuariosService = inject(UsuariosService);
    
    //para saber quién es el administrador que está operando en la sesión.
    protected readonly authService = inject(AuthService);

    // Estados reactivos con Signals
    //Almacena el arreglo de todos los usuarios traídos de MongoDB.
    readonly usuarios = signal<Usuario[]>([]);

    readonly cargando = signal<boolean>(true);
    //Se activa mientras el backend procesa la creación de un nuevo usuario, deshabilitando el botón para evitar doble click.
    readonly guardando = signal<boolean>(false);

    //Controla la visibilidad de la ventana emergente con el formulario de alta.
    readonly modalCrearVisible = signal<boolean>(false);

    // Campos del formulario de nuevo usuario
    nuevoNombre = '';
    nuevoApellido = '';
    nuevoCorreo = '';
    nuevoUsuario = '';
    nuevaContrasena = '';
    nuevaFechaNacimiento = '';
    nuevaDescripcion = '';
    nuevoPerfil: 'usuario' | 'administrador' = 'usuario'; // Dos radio buttons requeridos

    // Modal de aviso estándar
    readonly modalVisible = signal<boolean>(false);
    readonly modalTitulo = signal<string>('Aviso');
    readonly modalMensaje = signal<string>('');
    readonly modalTipo = signal<'error' | 'exito' | 'info'>('info');


    ngOnInit(): void {
        this.cargarUsuarios();
    }

    // Carga el listado de usuarios desde NestJS
    cargarUsuarios(): void {
        this.cargando.set(true);
        this.usuariosService.obtenerTodos().subscribe({
            next: (lista) => {
                this.usuarios.set(lista);
                this.cargando.set(false);
            },
            error: () => {
                this.cargando.set(false);
                this.mostrarAviso('Error', 'No se pudo cargar la lista de usuarios.', 'error');
            },
        });
    }

    // Abre el modal para dar de alta
    //Al tocar + Nuevo Usuario, limpia todas las variables para no arrastrar datos viejos y abre el modal poniendo modalCrearVisible.set(true)
    abrirModalCrear(): void {
        this.nuevoNombre = '';
        this.nuevoApellido = '';
        this.nuevoCorreo = '';
        this.nuevoUsuario = '';
        this.nuevaContrasena = '';
        this.nuevaFechaNacimiento = '';
        this.nuevaDescripcion = '';
        this.nuevoPerfil = 'usuario';
        this.modalCrearVisible.set(true);
    }

    cerrarModalCrear(): void {
        this.modalCrearVisible.set(false);
    }

    // Envía el formulario para crear un usuario con el rol elegido
    onCrearUsuario(): void {

        //Valida los campos en el cliente (que no estén vacíos y contraseña de mínimo 6 caracteres).
        if (!this.nuevoNombre.trim() || !this.nuevoApellido.trim() || !this.nuevoCorreo.trim() ||
            !this.nuevoUsuario.trim() || !this.nuevaContrasena || !this.nuevaFechaNacimiento) {
            this.mostrarAviso('Campos incompletos', 'Por favor completá todos los campos obligatorios.', 'error');
            return;
        }

        if (this.nuevaContrasena.length < 6) {
            this.mostrarAviso('Contraseña corta', 'La contraseña debe tener al menos 6 caracteres.', 'error');
            return;
        }

        this.guardando.set(true);

        //Arma el objeto tipado CrearUsuarioAdminData con el rol elegido en el radio button
        const datos: CrearUsuarioAdminData = {
            nombre: this.nuevoNombre.trim(),
            apellido: this.nuevoApellido.trim(),
            correo: this.nuevoCorreo.trim().toLowerCase(),
            nombreUsuario: this.nuevoUsuario.trim(),
            contrasena: this.nuevaContrasena,
            fechaNacimiento: this.nuevaFechaNacimiento,
            descripcion: this.nuevaDescripcion.trim(),
            perfil: this.nuevoPerfil,
        };

        //Envía POST /usuarios.
        this.usuariosService.crearUsuarioAdmin(datos).subscribe({
            //Al responder con éxito: cierra el modal y usa this.usuarios.update(...) para insertar el usuario al principio de la tabla al instante, sin recargar toda la página.
            next: (creado) => {
                this.guardando.set(false);
                this.cerrarModalCrear();
                this.usuarios.update((actuales) => [creado, ...actuales]);
                this.mostrarAviso('Usuario Creado', `El usuario @${creado.nombreUsuario} fue creado exitosamente.`, 'exito');
            },
            error: (err) => {
                this.guardando.set(false);
                const msg = err.error?.message || 'No se pudo crear el usuario.';
                this.mostrarAviso('Error al crear', Array.isArray(msg) ? msg[0] : msg, 'error');
            },
        });
    }


    // Alterna entre baja lógica y alta lógica
    onToggleEstado(user: Usuario): void {

        // Seguridad de interfaz: no permitir deshabilitarse a uno mismo
        //Si el ID coincide con el usuario actualmente logueado, 
        // cancela la acción para no bloquear la cuenta con la que estamos administrando.
        if (user._id === this.authService.usuarioActual()?._id) {
            this.mostrarAviso('Acción no permitida', 'No podés deshabilitar tu propia cuenta en sesión.', 'error');
            return;
        }

        const estaActivo = user.activo !== false;

        if (estaActivo) {
            // Baja lógica
            this.usuariosService.deshabilitar(user._id).subscribe({
                //Si el usuario tiene activo: true, llama a DELETE /usuarios/:id. El backend setea activo: false.
                next: (actualizado) => {
                    this.actualizarUsuarioEnLista(actualizado);
                    this.mostrarAviso('Cuenta Deshabilitada', `El usuario @${user.nombreUsuario} no podrá ingresar a la app.`, 'info');
                },
                error: () => this.mostrarAviso('Error', 'No se pudo deshabilitar al usuario.', 'error'),
            });
        } else {
            // Alta lógica
            this.usuariosService.habilitar(user._id).subscribe({
                //Si tiene activo: false, llama a POST /usuarios/:id/habilitar. El backend setea activo: true
                next: (actualizado) => {
                    this.actualizarUsuarioEnLista(actualizado);
                    this.mostrarAviso('Cuenta Rehabilitada', `El usuario @${user.nombreUsuario} vuelve a tener acceso a la app.`, 'exito');
                },
                error: () => this.mostrarAviso('Error', 'No se pudo habilitar al usuario.', 'error'),
            });
        }
    }

    //Recorre el arreglo local con .map() y actualiza el campo activo de ese usuario específico. 
    // El botón cambia de color y texto de inmediato en la tabla.
    private actualizarUsuarioEnLista(modificado: Usuario): void {
        this.usuarios.update((actuales) =>
            actuales.map((u) => (u._id === modificado._id ? { ...u, activo: modificado.activo } : u))
        );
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