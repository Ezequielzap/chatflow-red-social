# ChatFlow — Red Social (Trabajo Práctico #2)

**Cátedra:** Programación IV — Tecnicatura Universitaria en Programación  
**Institución:** Universidad Tecnológica Nacional — Facultad Regional Avellaneda (UTN-FRA)  
**Docentes:** Lic. Ricardo Gastón Plazas | Manuel Quintana  
**Alumno:** Hernan Ezequiel Zapata  
**Ciclo Lectivo:** 2026 — 2° Cuatrimestre  

---

## Enlaces de Despliegue (Hosting)

- **Backend (Render):** [https://chatflow-backend-v50h.onrender.com/](https://chatflow-backend-v50h.onrender.com/) *(Activo, conectado a MongoDB Atlas)*
- **Frontend (Vercel):** [https://hernan-zapata-tp-2-prog-4-2026-c2.vercel.app/](https://hernan-zapata-tp-2-prog-4-2026-c2.vercel.app/) *(Activo, aplicación cliente)*

---

## Tecnologías Utilizadas

### Frontend
- **Framework:** Angular (Standalone Components, Signals reactivos, Control Flow `@if` / `@for`).
- **Formularios y Validaciones:** Template-driven Forms con `[(ngModel)]` y validaciones directas.
- **Navegación:** Angular Router con redirección automática y barra de navegación contextual.
- **Alertas y Diálogos:** Componente Modal propio reutilizable en HTML/CSS, eliminando al 100% el uso de `alert()`.
- **Identidad Visual:** Favicon propio de ChatFlow integrado en `index.html` y diseño oscuro uniforme.

### Backend
- **Framework:** NestJS (Node.js con TypeScript, arquitectura modular basada en decoradores e inyección de dependencias).
- **Base de Datos:** MongoDB Atlas a través de Mongoose ODM (`@nestjs/mongoose`).
- **Seguridad:** Encriptación de contraseñas con `bcryptjs` utilizando un factor de costo (`salt`) de 10 rondas.
- **Validación de Datos:** Data Transfer Objects (DTOs) con `class-validator` y `class-transformer` mediante `ValidationPipe` global.
- **CORS y Cargas:** CORS habilitado y parser de Express configurado a 10MB para soportar avatares en Base64.
- **Gestión de Archivos en la Nube:** Integración con Cloudinary (`cloudinary`) y procesamiento de subidas en memoria con Multer (`multer`).

---

## Cómo Ejecutar el Proyecto en Local

Para probar el proyecto en un entorno local, se deben iniciar dos terminales en simultáneo:

### Terminal 1: Servidor Backend (NestJS)
```bash
cd backend
npm run start:dev
```
El servidor quedará escuchando en `http://localhost:3000` y conectado automáticamente a MongoDB Atlas.

### Terminal 2: Cliente Frontend (Angular)
```bash
cd frontend
npm start
```
La aplicación cliente compilará y quedará disponible en `http://localhost:4200`.  
En modo desarrollo, el frontend se comunica de forma transparente con el backend local en el puerto 3000.

---

## Sprint #1 — Alcance Implementado

### Frontend
1. **Pantalla de Registro (`/registro`):**
   - Formulario completo con los 8 campos requeridos: Nombre, Apellido, Correo electrónico, Nombre de usuario, Contraseña, Repetir contraseña, Fecha de nacimiento y Descripción breve (opcional).
   - Selector de Tipo de Perfil con valor por defecto **Usuario** y opción de seleccionar **Administrador**.
   - Campo de tipo archivo (`input[type="file"]`) para subir la foto de perfil con lectura en tiempo real vía `FileReader` y previsualización circular.
   - Validaciones de campos obligatorios, formato de correo, contraseña segura (mínimo 8 caracteres, 1 mayúscula y 1 número) y coincidencia de claves.
2. **Pantalla de Inicio de Sesión (`/login`):**
   - Formulario con validación de ingreso indistinto por correo electrónico o por nombre de usuario.
   - Validación de contraseña (mínimo 8 caracteres, 1 mayúscula y 1 número).
   - Manejo de sesión persistente en `localStorage` mediante Signals en `AuthService`.
3. **Pantalla de Publicaciones (`/publicaciones`):**
   - Pantalla creada y navegable (contenido funcional previsto para el Sprint #2).
4. **Pantalla de Mi Perfil (`/mi-perfil`):**
   - Pantalla creada y navegable (contenido funcional previsto para el Sprint #2).
5. **Barra de Navegación (`Navbar`):**
   - Barra superior fija con logotipo de ChatFlow, enlaces a las pantallas, nombre de usuario conectado y botón de **Cerrar Sesión**.
6. **Componente Modal:**
   - Sistema de modales propios para retroalimentación de errores y confirmaciones sin invocar funciones bloqueantes nativas del navegador.

### Backend
1. **Módulo de Usuarios (`usuarios.module.ts`):**
   - Esquema de usuario en MongoDB (`usuario.schema.ts`) con marcas temporales (`timestamps`), unicidad estricta para `correo` y `nombreUsuario`, y atributos de perfil y foto.
   - Métodos en `UsuariosService` para búsqueda por identificador (`$or` por correo o nombre de usuario) y creación de documentos.
2. **Módulo de Autenticación (`auth.module.ts`):**
   - Endpoint `POST /auth/registro` (retorna HTTP `201 Created` o `409 Conflict` ante duplicados).
   - Endpoint `POST /auth/login` (retorna HTTP `200 OK` o `401 Unauthorized` ante credenciales inválidas).
   - Retorno sanitizado de los datos del usuario omitiendo la contraseña encriptada.
3. **Módulo de Publicaciones (`publicaciones.module.ts`):**
   - Inicialización modular de publicaciones para estructurar el backend según la consigna.

---

## Sprint #2 — Alcance Implementado

### Frontend
1. **Muro de Publicaciones (`/publicaciones`):**
   - Listado interactivo de publicaciones con diseño en tarjetas modulares (`<app-publicaciones-card>`).
   - Formulario de creación de publicación con dropzone de imagen (drag & drop, previsualización instantánea y opción de remover).
   - Pestañas de ordenamiento: "Más recientes" (orden cronológico por defecto) y "Más populares" (orden por cantidad de Me gusta).
   - Paginación dinámica con parámetros `offset` y `limit` (botones Anterior / Siguiente).
   - Botón de interacción para dar y quitar "Me gusta" con actualización reactiva del contador.
   - Baja lógica de publicaciones propias (o de cualquier publicación si el usuario tiene rol Administrador) con modal de confirmación.
2. **Pantalla Mi Perfil (`/mi-perfil`):**
   - Encabezado con datos del usuario logueado: nombre, apellido, nombre de usuario, correo, perfil y avatar.
   - Pestañas de navegación:
     - **Publicaciones:** lista de las últimas 3 publicaciones creadas por el usuario.
     - **Información:** visualización de biografía y fecha de nacimiento.
3. **Barra de Navegación (`Navbar`):**
   - Acceso directo a Mi Perfil mediante el avatar y nombre de usuario.

### Backend
1. **Módulo de Publicaciones (`publicaciones.module.ts`):**
   - Esquema en MongoDB (`publicacion.schema.ts`) con campos para título, descripción, `imagen_url`, `imagen_public_id`, array de `likes`, flag de baja lógica `activa` y marcas de tiempo (`timestamps`).
   - Endpoint `POST /publicaciones`: subida multipart interceptada con Multer en memoria (límite 5MB).
   - Patrón **Rollback**: si la base de datos rechaza la creación, la imagen subida a Cloudinary se destruye automáticamente para evitar archivos huérfanos.
   - Endpoint `GET /publicaciones`: listado paginado con soporte de `limit`, `offset`, filtro por autor (`usuario_id`), orden por fecha y orden por popularidad mediante aggregation pipeline (`$size` de likes).
   - Endpoints `POST /publicaciones/:id/like` y `DELETE /publicaciones/:id/like`: toggle atómico de Me gusta mediante `$addToSet` y `$pull`.
   - Endpoint `DELETE /publicaciones/:id`: baja lógica (`activa: false`) restringida al autor del post o usuarios con rol Administrador, con limpieza del asset en Cloudinary.
2. **Módulo de Cloudinary (`cloudinary.module.ts`):**
   - Servicio (`cloudinary.service.ts`) para subida mediante streams (`upload_stream`) a la carpeta `chatflow/publicaciones` y eliminación remota por `public_id`.

---

## Gestión de Ramas y Metodología Git

- **Rama de Trabajo Actual:** `rama-sprint-2` (contiene todo el código del Sprint 2 listo para evaluación).
- **Rama Sprint 1:** `rama-sprint-1` (Pull Request #1 abierto hasta la defensa oral según indicación docente).
- **Rama Principal:** `main` (se integrará mediante Pull Request al finalizar la cursada).

---

## Sprint #3 — Alcance Implementado

### Frontend
1. **Pantalla de Detalle de Publicación (`/publicaciones/:id`):**
   - Vista individual y ampliada del post seleccionado al hacer clic en el título o en el botón de comentar desde el muro.
   - Listado cronológico de comentarios con avatar, nombre de usuario, fecha y texto.
2. **Sistema y Paginación de Comentarios:**
   - Formulario para redactar y enviar comentarios con validación de campo no vacío.
   - Paginación dinámica mediante botón **"Cargar más"**, que concatena los comentarios más antiguos a la lista visible sin recargar la página.
3. **Edición de Comentarios Propios:**
   - Botón de edición disponible únicamente para los comentarios creados por el usuario activo.
   - Edición en línea con campo de texto interactivo, cancelación y guardado, reflejando la etiqueta *(editado)*.
4. **Pantalla de Cargando (Splash Screen):**
   - Pantalla inicial limpia y estilizada en la ruta raíz (`/`) con logotipo de ChatFlow y animación.
   - Verificación automática del token JWT contra el backend; si es válido redirige a `/publicaciones`, y si expiró o no existe redirige a `/login`.
5. **Control de Sesión con Contador y Modal:**
   - Temporizador automático configurado a los 10 minutos de sesión activa.
   - Modal global con reloj digital en cuenta regresiva de 5 minutos antes del vencimiento definitivo.
   - Opciones para extender la sesión (renueva el token JWT por otros 15 minutos sin interrumpir al usuario) o cerrar sesión.

### Backend
1. **Submódulo de Comentarios (`comentarios.controller.ts`):**
   - Esquema embebido `ComentarioSchema` dentro de `PublicacionSchema` con subdocumentos y marcas temporales.
   - Endpoint `POST /publicaciones/:id/comentarios`: inserción del comentario con validación mediante `CrearComentarioDto`.
   - Endpoint `GET /publicaciones/:id/comentarios`: listado con soporte de ordenación cronológica y paginación con `limit` y `offset`.
   - Endpoint `PUT /publicaciones/:id/comentarios/:comentarioId`: edición restringida al autor del comentario (HTTP 403 Forbidden si no corresponde) y flag `modificado: true`.
2. **Endpoint de Detalle de Publicación:**
   - Endpoint `GET /publicaciones/:id`: devuelve la publicación con autor y usuarios de comentarios poblados.
3. **Módulo de Autenticación con JWT (`@nestjs/jwt`):**
   - Configuración de `JwtModule` con expiración estricta de 15 minutos (`signOptions: { expiresIn: '15m' }`).
   - Generación de token firmado en `POST /auth/login` y `POST /auth/registro` con payload estándar (`sub`, `correo`, `nombreUsuario`, `perfil`).
4. **Endpoints de Validación y Renovación de Sesión:**
   - Endpoint `POST /auth/autorizar`: valida la firma criptográfica y expiración del token, verificando la persistencia del usuario en MongoDB.
   - Endpoint `POST /auth/refrescar`: renueva el token por otros 15 minutos manteniendo los datos de sesión.

---

## Sprint #4 — Alcance Implementado (Final)

### Frontend
1. **Administrador en Publicaciones:**
   - Si el usuario en sesión posee rol de administrador, se visualiza el botón de baja en todas las publicaciones del muro (no solo en las propias).
   - Ejecución de baja lógica confirmada: la publicación y sus comentarios asociados dejan de estar disponibles de inmediato en la aplicación.
2. **Dashboard de Gestión de Usuarios (`/dashboard/usuarios`):**
   - Acceso restringido exclusivamente a administradores mediante `authGuard` y `adminGuard`.
   - Tabla responsiva con listado general de usuarios, avatares, correos, insignias de rol y estado.
   - Formulario modal para dar de alta nuevos usuarios con selector obligatorio mediante **dos radio buttons** para definir el rol (`usuario` o `administrador`).
   - Acciones de baja lógica y alta lógica por usuario con protección contra autodeshabilitación del administrador en sesión.
   - Intercepción de cuentas deshabilitadas con notificación clara al intentar iniciar sesión.
3. **Dashboard de Métricas y Estadísticas (`/dashboard/estadisticas`):**
   - Panel visual con 3 gráficos interactivos implementados con **Chart.js**:
     - *Publicaciones por usuario en lapso de tiempo:* Gráfico de Barras.
     - *Comentarios a lo largo del tiempo:* Gráfico de Líneas temporales.
     - *Comentarios en cada publicación:* Gráfico de Dona.
   - Selector reactivo con filtro por rango de fechas (desde / hasta) con recarga automática y destrucción de instancias de `Chart` para evitar fugas de memoria.
4. **Extensiones Propias de Angular:**
   - **3 Pipes Propias:**
     - `tiempoRelativo` (`TiempoRelativoPipe`): cálculo y formateo de tiempo transcurrido en lenguaje natural.
     - `recortarTexto` (`RecortarTextoPipe`): truncado seguro de textos extensos a 140 caracteres con sufijo elíptico.
     - `rolBadge` (`RolBadgePipe`): normalización y formateo formal de perfiles de usuario.
   - **3 Directivas Propias:**
     - `appResaltar` (`ResaltarDirective`): directiva de atributo con `Renderer2` y `@HostListener` para efectos hover y elevación.
     - `appImgFallback` (`ImgFallbackDirective`): directiva de atributo que escucha el evento nativo `error` en etiquetas `<img>` y sustituye imágenes rotas por un avatar seguro.
     - `*appSoloAdmin` (`SoloAdminDirective`): directiva estructural que manipula `TemplateRef` y `ViewContainerRef` para insertar o destruir elementos del DOM según el rol del usuario.
5. **Progressive Web App (PWA):**
   - Soporte PWA con `@angular/service-worker` y registro en `app.config.ts` (`!isDevMode()`).
   - Archivo `manifest.webmanifest` con colores institucionales (`#0f172a`), modo `standalone` e íconos de resolución múltiple.
   - Archivo `ngsw-config.json` con grupos de recursos `prefetch` (App Shell) y `lazy` (assets multimedia).
   - Instalabilidad verificada en escritorio y dispositivos móviles con soporte para ejecución offline.

### Backend
1. **Módulo de Usuarios (`usuarios.controller.ts` & `usuarios.service.ts`):**
   - Controlador protegido íntegramente con `@UseGuards(JwtAuthGuard, AdminGuard)`.
   - Endpoint `GET /usuarios`: listado completo de cuentas registradas.
   - Endpoint `POST /usuarios`: alta administrativa con validación mediante `CrearUsuarioAdminDto` y asignación de rol.
   - Endpoint `DELETE /usuarios/:id`: baja lógica (`activo: false`) con verificación en servidor que prohíbe al admin deshabilitarse a sí mismo (HTTP 400 Bad Request).
   - Endpoint `POST /usuarios/:id/habilitar`: alta lógica (`activo: true`).
2. **Bloqueo y Seguridad de Cuentas Deshabilitadas (`auth.service.ts`):**
   - Bloqueo en `login` con excepción `UnauthorizedException('Tu cuenta ha sido deshabilitada por un administrador')`.
   - Validación inmediata en `autorizar` y `refrescar` para revocar el acceso a usuarios deshabilitados con sesión abierta.
3. **Módulo de Estadísticas (`estadisticas.controller.ts` & `publicaciones.service.ts`):**
   - Endpoints analíticos protegidos con `JwtAuthGuard` y `AdminGuard`:
     - `GET /estadisticas/publicaciones-por-usuario`
     - `GET /estadisticas/comentarios-totales`
     - `GET /estadisticas/comentarios-por-publicacion`
   - Implementación de **Pipelines de Agregación en MongoDB** con `$match`, `$group`, `$lookup`, `$unwind`, `$dateToString`, `$project`, `$sort` y `$limit`.
4. **Seguridad y Trazabilidad por Token JWT (Corrección Sprint 3):**
   - Extracción de autor mediante `@UsuarioActual('sub')` y `JwtAuthGuard` en publicaciones y comentarios, garantizando integridad contra suplantación de identidad.
   - Cálculo de expiración del token respaldado por el claim criptográfico `exp`.

---

## Gestión de Ramas y Metodología Git

- **Rama de Trabajo Actual:** `rama-sprint-4` (contiene todo el código del Sprint 4 listo para evaluación).
- **Pull Request Sprint 4:** Pull Request #4 (`rama-sprint-4` hacia `main`).
- **Rama Sprint 3:** `rama-sprint-3` (Pull Request #3).
- **Rama Sprint 2:** `rama-sprint-2` (Pull Request #2).
- **Rama Sprint 1:** `rama-sprint-1` (Pull Request #1).
- **Rama Principal:** `main` (se integrará mediante Pull Request al finalizar la cursada).