# ChatFlow — Red Social (Trabajo Práctico #2)

**Cátedra:** Programación IV — Tecnicatura Universitaria en Programación  
**Institución:** Universidad Tecnológica Nacional — Facultad Regional Avellaneda (UTN-FRA)  
**Docentes:** Lic. Ricardo Gastón Plazas | Manuel Quintana  
**Alumno:** Hernan Ezequiel Zapata  
**Ciclo Lectivo:** 2026 — 2° Cuatrimestre  

---

## Enlaces de Despliegue (Hosting)

- **Backend (Render):** [https://chatflow-backend-v50h.onrender.com/](https://chatflow-backend-v50h.onrender.com/) *(Activo, conectado a MongoDB Atlas)*
- **Frontend (Vercel):** *Se configurará el enlace definitivo el día de entrega oficial*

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
   - Campo de tipo archivo (`input[type="file"]`) para subir la foto de perfil con lectura en tiempo real vía `FileReader` y previsualización circular de 88px.
   - Validaciones de campos obligatorios, formato de correo, contraseña segura (mínimo 8 caracteres, 1 mayúscula y 1 número) y coincidencia de claves.
2. **Pantalla de Inicio de Sesión (`/login`):**
   - Formulario con validación de ingreso indistinto por correo electrónico o por nombre de usuario.
   - Validación de contraseña (mínimo 8 caracteres, 1 mayúscula y 1 número).
   - Manejo de sesión persistente en `localStorage` mediante Signals en `AuthService`.
3. **Pantalla de Publicaciones (`/publicaciones`):**
   - Muro de bienvenida limpio y centrado que saluda al usuario conectado con su avatar y nombre.
   - Estructura base preparada para la incorporación de posteos e interactividad en el Sprint #2.
4. **Pantalla de Mi Perfil (`/mi-perfil`):**
   - Vista de perfil con avatar ampliado a 105px, `@nombreUsuario` como titular principal, nombre completo, insignia de rol (Usuario / Administrador), correo, fecha de nacimiento y descripción.
5. **Barra de Navegación (`Navbar`):**
   - Barra superior fija con logotipo de ChatFlow, enlaces a secciones, foto en miniatura del usuario conectado y botón de **Cerrar Sesión**.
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

## Gestión de Ramas y Metodología Git

- **Rama de Trabajo:** `rama-sprint-1` (todo el código desarrollado para el primer sprint se encuentra centralizado y verificado en esta rama, sin adelantos del Sprint 2).
- **Rama Principal:** `main` (se integrará mediante Pull Request una vez cumplida la instancia de evaluación).
