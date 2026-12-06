# ChatFlow — Red Social Full-Stack

Aplicación web progresiva (**PWA**) de red social desarrollada de punta a punta con **Angular**, **NestJS** y **MongoDB Atlas**. Incluye autenticación stateless con JWT y refresco de sesión, muro de publicaciones con carga de imágenes en la nube, comentarios paginados editables, panel de administración de usuarios y dashboard de métricas con gráficos interactivos respaldados por **Aggregation Pipelines**.

<p>
  <img src="https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white" alt="Angular" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="Chart.js" />
  <img src="https://img.shields.io/badge/Cloudinary-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white" alt="Cloudinary" />
  <img src="https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA" />
</p>

---

## Despliegue en Producción

- **Aplicación Web (Vercel):** [https://hernan-zapata-tp-2-prog-4-2026-c2.vercel.app/](https://hernan-zapata-tp-2-prog-4-2026-c2.vercel.app/)
- **API REST (Render):** [https://chatflow-backend-v50h.onrender.com/](https://chatflow-backend-v50h.onrender.com/)

> Nota: El backend está alojado en el plan gratuito de Render, por lo que la primera petición tras un período de inactividad puede demorar unos segundos mientras el servicio reactiva su instancia.

---

## Funcionalidades Principales

### Autenticación, Seguridad y Control de Sesión
- Registro e inicio de sesión indistinto por correo electrónico o nombre de usuario, con contraseñas encriptadas mediante `bcryptjs` (salt de 10 rondas).
- Autenticación stateless mediante **JSON Web Tokens (JWT)** con expiración de 15 minutos, validados en servidor con `JwtAuthGuard`, `AdminGuard` y decorador personalizado `@UsuarioActual`.
- Interceptor HTTP en Angular (`authInterceptor`) que inyecta automáticamente el encabezado `Authorization: Bearer <token>` en cada petición saliente.
- Pantalla inicial de verificación de sesión (*Splash Screen*) y temporizador automático con modal de cuenta regresiva a los 10 minutos para extender el token (`/auth/refrescar`) o cerrar sesión limpiamente evitando fugas de memoria.
- Bloqueo inmediato de acceso para cuentas deshabilitadas por un administrador.

### Muro de Publicaciones y Multimedia
- Creación de publicaciones con subida de imágenes multipart (Multer en memoria + streams hacia **Cloudinary**) y patrón **rollback**: si falla el guardado en MongoDB, el archivo remoto se elimina automáticamente para no dejar huérfanos.
- Ordenamiento por fecha (más recientes) o popularidad (Aggregation Pipeline con `$size` sobre `likes`) y paginación dinámica con `limit` y `offset`.
- Sistema atómico de "Me gusta" en MongoDB usando `$addToSet` y `$pull` para evitar duplicados.
- Baja lógica (`activa: false`) disponible para el autor o para cualquier administrador, con limpieza de imagen en la nube.

### Detalle de Publicación y Comentarios
- Subdocumentos embebidos en MongoDB (`ComentarioSchema`) poblados con datos públicos del autor.
- Paginación acumulativa ("Cargar más") utilizando Angular Signals (`.update()`) sin perder los elementos ya visibles.
- Edición en línea restringida estrictamente al autor del comentario (validada en servidor con HTTP `403 Forbidden`), marcando visualmente los mensajes editados.

### Panel de Administración y Analítica (`/dashboard`)
- **Gestión de Usuarios (`/dashboard/usuarios`):** Listado general, alta administrativa con selección de rol (`usuario` / `administrador`), alta/baja lógica y prevención de autodeshabilitación en cliente y servidor.
- **Métricas y Estadísticas (`/dashboard/estadisticas`):** Tres gráficos interactivos con **Chart.js** (barras, líneas y dona) filtrables por rango de fechas y calculados directamente en MongoDB mediante **Aggregation Pipelines** (`$match`, `$unwind`, `$group`, `$lookup`, `$dateToString`, `$project`, `$sort`, `$limit`).

### Extensiones de Angular y PWA
- **Pipes personalizados:** `tiempoRelativo`, `recortarTexto` y `rolBadge`.
- **Directivas personalizadas:** `appResaltar` (atributo con `Renderer2` y `@HostListener`), `appImgFallback` (reemplazo automático ante imágenes rotas) y `*appSoloAdmin` (estructural con `TemplateRef` y `ViewContainerRef`).
- **Progressive Web App (PWA):** Configurada con `@angular/service-worker`, `manifest.webmanifest` en modo `standalone` y estrategias de caché (`prefetch` / `lazy`) en `ngsw-config.json`.

---

## Arquitectura del Proyecto

```text
chatflow-red-social/
├── backend/                  # API REST modular con NestJS + TypeScript
│   ├── src/
│   │   ├── auth/             # JWT, Guards (JwtAuthGuard, AdminGuard), @UsuarioActual, DTOs
│   │   ├── usuarios/         # Esquema Usuario, CRUD y alta/baja lógica administrativa
│   │   ├── publicaciones/    # Publicaciones, Comentarios embebidos y Estadísticas (aggregate)
│   │   └── cloudinary/       # Servicio de subida por streams y limpieza remota
│   └── .env.example          # Plantilla de variables de entorno
└── frontend/                 # SPA / PWA en Angular (Standalone Components + Signals)
    ├── src/app/
    │   ├── components/       # Navbar, Modal reutilizable, Tarjetas de publicación
    │   ├── directives/       # appResaltar, appImgFallback, *appSoloAdmin
    │   ├── guards/           # authGuard, adminGuard
    │   ├── interceptors/     # authInterceptor (Bearer token)
    │   ├── pages/            # Cargando, Login, Registro, Publicaciones, Detalle, Perfil, Dashboards
    │   ├── pipes/            # tiempoRelativo, recortarTexto, rolBadge
    │   └── services/         # AuthService, PublicacionesService, UsuariosService, EstadisticasService
    └── ngsw-config.json      # Configuración del Service Worker PWA
```

---

## Endpoints Principales de la API

| Módulo | Método | Ruta | Protección | Descripción |
| :--- | :---: | :--- | :---: | :--- |
| **Auth** | `POST` | `/auth/registro` | Pública | Registro de usuario y emisión de JWT |
| **Auth** | `POST` | `/auth/login` | Pública | Inicio de sesión por email o usuario |
| **Auth** | `POST` | `/auth/autorizar` | Pública | Valida vigencia de token y cuenta activa |
| **Auth** | `POST` | `/auth/refrescar` | Pública | Renueva el JWT por 15 minutos adicionales |
| **Publicaciones** | `GET` | `/publicaciones` | Pública | Listado paginado con orden por fecha o likes |
| **Publicaciones** | `POST` | `/publicaciones` | JWT | Crea publicación con imagen opcional en Cloudinary |
| **Publicaciones** | `DELETE` | `/publicaciones/:id` | JWT | Baja lógica (autor o administrador) |
| **Likes** | `POST` / `DELETE` | `/publicaciones/:id/like` | JWT | Toggle atómico de "Me gusta" |
| **Comentarios** | `GET` / `POST` | `/publicaciones/:id/comentarios` | Pública / JWT | Listado paginado y alta de comentarios |
| **Comentarios** | `PUT` | `/publicaciones/:id/comentarios/:cid` | JWT | Edición restringida al autor (`modificado: true`) |
| **Usuarios** | `GET` / `POST` | `/usuarios` | JWT + Admin | Listado y alta administrativa de usuarios |
| **Usuarios** | `DELETE` / `POST` | `/usuarios/:id` · `.../habilitar` | JWT + Admin | Baja y alta lógica de cuentas |
| **Estadísticas** | `GET` | `/estadisticas/publicaciones-por-usuario` | JWT + Admin | Pipeline de publicaciones por autor |
| **Estadísticas** | `GET` | `/estadisticas/comentarios-totales` | JWT + Admin | Pipeline de comentarios agrupados por fecha |
| **Estadísticas** | `GET` | `/estadisticas/comentarios-por-publicacion` | JWT + Admin | Pipeline de publicaciones más comentadas |

---

## Ejecución en Entorno Local

### 1. Clonar el repositorio
```bash
git clone https://github.com/Ezequielzap/chatflow-red-social.git
cd chatflow-red-social
```

### 2. Configurar y levantar el Backend (NestJS)
```bash
cd backend
npm install
```
Creá un archivo `.env` tomando como base `.env.example` con tus credenciales de MongoDB Atlas, `JWT_SECRET` y Cloudinary:
```bash
cp .env.example .env
npm run start:dev
```
El servidor quedará escuchando en `http://localhost:3000`.

### 3. Levantar el Frontend (Angular)
En una segunda terminal:
```bash
cd frontend
npm install
npm start
```
La aplicación estará disponible en `http://localhost:4200`.

---

## Autor

**Hernán Ezequiel Zapata** — Técnico Universitario en Programación (UTN-FRA)  
GitHub: [@Ezequielzap](https://github.com/Ezequielzap)
