# Catálogo de Productos PERN

## Descripción del proyecto

Catálogo PERN es una aplicación web desarrollada como proyecto final de la asignatura de Ingeniería de Software. Su objetivo es permitir la consulta y administración de un catálogo de productos mediante una interfaz sencilla y una base de datos.

El sistema permite visualizar productos, registrar nuevos artículos, modificar su información y eliminarlos. También cuenta con un sistema de inicio de sesión y control de permisos para proteger las operaciones administrativas.

El proyecto utiliza la arquitectura PERN, integrada por PostgreSQL, Express, React y Node.js.

## Tecnologías utilizadas

| Tecnología | Función |
|---|---|
| PostgreSQL | Almacenamiento de productos, usuarios y sesiones. |
| Neon | Servicio de base de datos PostgreSQL en la nube. |
| Express | Desarrollo de la API REST. |
| Node.js | Ejecución del servidor backend. |
| React | Interfaz de usuario del catálogo. |
| Vite | Herramienta de desarrollo y compilación del frontend. |
| JWT | Autenticación mediante tokens. |
| bcryptjs | Protección de contraseñas mediante hashes. |
| Jest y Supertest | Pruebas automatizadas del backend. |
| Postman | Pruebas de los endpoints de la API. |
| Render | Despliegue público del frontend y backend. |
| GitHub | Control de versiones y colaboración del equipo. |
| Zod | Validación de los datos recibidos por la API. |
| Axios | Comunicación del frontend con la API. |
| GitHub Projects | Organización de las historias de usuario y registro de evidencias. |
| Visual Studio Code | Editor utilizado para el desarrollo. |

## Funcionalidades implementadas

### HU01 — Consulta de productos

Permite visualizar los productos almacenados en la base de datos, incluyendo su nombre, precio e imagen.

La consulta está disponible para todos los visitantes, incluso sin iniciar sesión.

### HU02 — Registro de productos

Permite que un usuario con permisos de administrador agregue nuevos productos al catálogo indicando nombre, precio y URL de imagen.

La información se almacena en PostgreSQL y se refleja en la interfaz.

### HU03 — Edición de productos

Permite modificar los datos de un producto existente y guardar los cambios en la base de datos.

### HU04 — Eliminación de productos

Permite eliminar productos registrados en el catálogo mediante un botón de confirmación, siempre que el usuario tenga permisos de administrador.

Después de realizar cualquiera de estas operaciones, el catálogo se actualiza automáticamente.

### INV01 — Inicio de sesión y control de acceso

Se implementó un sistema de autenticación mediante correo electrónico y contraseña.

El sistema utiliza JWT almacenados en cookies HttpOnly y permite distinguir los permisos de los usuarios.

Se establecieron dos roles:

- **Administrador:** puede consultar, registrar, editar y eliminar productos.
- **Viewer:** puede consultar productos, pero no puede modificarlos.

Los visitantes sin sesión también pueden consultar el catálogo.

Además, se incorporó un sistema de revocación de sesiones mediante la tabla `user_sessions`, que permite invalidar los tokens después de cerrar sesión.

### HU05 — Despliegue del sistema

Se publicó la aplicación en Render, utilizando servicios independientes para el frontend y el backend.

El backend se conecta con PostgreSQL mediante Neon, mientras que el frontend consume los endpoints públicos de la API.

Se realizaron pruebas desde otro dispositivo para verificar que el sistema se encuentra disponible fuera del entorno local.

## Enlaces del proyecto

**Aplicación web (frontend):**

https://catalogo-pern-34z8.onrender.com

**API REST (backend):**

https://catalogo-pern-api-ckc9.onrender.com

**Consulta pública de productos:**

https://catalogo-pern-api-ckc9.onrender.com/api/products

## Estructura general del proyecto

```text
catalogo-pern/
├── backend/
│   ├── src/
│   ├── tests/
│   ├── scripts/
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
├── database/
│   └── schema.sql
└── README.md
```

## Instalación y ejecución local

Para ejecutar el proyecto es necesario tener instalados Node.js y npm, así como disponer de una base de datos PostgreSQL.

### 1. Clonar el repositorio

```bash
git clone https://github.com/jababas/catalogo-pern.git
cd catalogo-pern
```

### 2. Configurar la base de datos

Crear una base de datos PostgreSQL en Neon.

Ejecutar el script:

```text
database/schema.sql
```

### 3. Configurar el backend

Entrar a la carpeta:

```bash
cd backend
npm install
```

Crear un archivo `.env` utilizando como referencia `.env.example`.

Variables necesarias:

```env
DATABASE_URL=URL_DE_CONEXION_POSTGRESQL
JWT_SECRET=CLAVE_SECRETA_SEGURA
CLIENT_ORIGIN=http://localhost:5173
PORT=3000
```

Iniciar el servidor:

```bash
npm run dev
```

La API estará disponible en:

http://localhost:3000/api/products

### 4. Configurar el frontend

En otra terminal:

```bash
cd frontend
npm install
```

Crear el archivo `.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

Iniciar React:

```bash
npm run dev
```

La aplicación estará disponible normalmente en:

http://localhost:5173

**Nota:** Las variables reales, contraseñas y credenciales de conexión no deben publicarse en GitHub.

## Endpoints principales

| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/products | Consultar productos |
| POST | /api/products | Registrar producto |
| PUT | /api/products/:id | Actualizar producto |
| DELETE | /api/products/:id | Eliminar producto |
| POST | /api/auth/login | Iniciar sesión |
| GET | /api/auth/me | Consultar usuario autenticado |
| POST | /api/auth/logout | Cerrar sesión |

Las operaciones POST, PUT y DELETE de productos requieren una sesión válida con rol de administrador.

## Pruebas realizadas

Durante el desarrollo se realizaron pruebas manuales y automatizadas para comprobar las funciones del sistema.

### Pruebas del backend

Se utilizaron Jest y Supertest para verificar los endpoints, la autenticación, los permisos y el comportamiento de las sesiones.

Para ejecutarlas:

```bash
cd backend
npm test
```

### Pruebas con Postman

Se comprobaron diferentes respuestas HTTP, incluyendo:

- 200 OK: solicitudes correctas.
- 201 Created: registro de productos.
- 204 No Content: eliminación de productos.
- 400 Bad Request: datos inválidos.
- 401 Unauthorized: usuario no autenticado.
- 403 Forbidden: usuario sin permisos.
- 404 Not Found: recurso inexistente.
- 429 Too Many Requests: límite de intentos excedido.
- 500 Internal Server Error: error interno del servidor.

### Pruebas de la segunda entrega (CRUD)

Durante la segunda entrega se realizaron pruebas con Postman y React.

**Registro**
- Registrar productos con datos válidos.
- Validar datos incorrectos.

**Edición**
- Actualizar productos existentes.
- Intentar actualizar productos inexistentes.
- Validar precios, nombres y URL.

**Eliminación**
- Eliminar un producto correctamente.
- Intentar eliminar nuevamente el mismo producto.
- Intentar eliminar un ID inexistente.
- Intentar eliminar un ID inválido.

### Pruebas de integración

Se comprobó desde la rama main que es posible consultar productos, registrar un producto, editarlo y eliminarlo.

También se verificó la persistencia de los cambios en PostgreSQL mediante Neon.

### Pruebas en producción

Se realizaron pruebas sobre la aplicación publicada en Render para comprobar:

- Consulta del catálogo público.
- Inicio de sesión del administrador.
- Registro, edición y eliminación de productos.
- Persistencia de los datos después de actualizar la página.
- Cierre de sesión.
- Permisos del usuario viewer.
- Acceso desde otro dispositivo.
- Consulta pública de la API.
- Rechazo de operaciones no autorizadas.
- Revocación de sesiones.

Las pruebas fueron realizadas satisfactoriamente y sus evidencias se registraron en GitHub Projects.

## Integrantes y responsabilidades

| Integrante | Responsabilidad |
|---|---|
| Javier Zarza Rojas | Desarrollo del backend, base de datos Neon, autenticación y despliegue de la API. |
| Omar | Desarrollo del frontend React e implementación de la interfaz de autenticación y su despliegue. |
| Natalia | Organización del tablero, pruebas del sistema, documentación y recopilación de evidencias. |

## Metodología de trabajo

El proyecto se desarrolló mediante historias de usuario organizadas en GitHub Projects.

Cada integrante trabajó en ramas independientes y utilizó Pull Requests para integrar sus cambios.

Las modificaciones fueron revisadas por otro integrante antes de fusionarse con main.

## Estado del proyecto

- Entrega 1: Consulta del catálogo - Completada.
- Entrega 2: CRUD completo y probado - Completada.
- Entrega 3: Despliegue y cierre - En revisión.

## Conclusión

El desarrollo del Catálogo PERN permitió aplicar conocimientos relacionados con bases de datos,