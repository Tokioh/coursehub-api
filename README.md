# CourseHub API - Sistema de Gestión Académica (NestJS & PostgreSQL)

API RESTful modular desarrollada con **NestJS**, **TypeScript** y **TypeORM** sobre **PostgreSQL** para la gestión de Cursos, Estudiantes y Matrículas. Diseñada bajo principios de arquitectura limpia, validación rigurosa de DTOs, paginación predecible, ordenamiento seguro y consultas compuestas con `QueryBuilder`.

---

## 🏗️ Arquitectura Modular y Persistencia

```text
src/
├── app.module.ts              # Configuración global, TypeORM PostgreSQL y registro de módulos
├── main.ts                    # Bootstrap de la aplicación y ValidationPipe global
├── common/                    # Contratos y tipos comunes del sistema
│   └── interfaces/
│       └── paginated-response.interface.ts # Contrato estándar { items, meta }
├── courses/                   # Módulo de Gestión de Cursos (Semana 6 · Sesión 11)
│   ├── courses.controller.ts  # GET /courses paginado y ordenable
│   ├── courses.module.ts
│   ├── courses.service.ts     # findAndCount, skip/take, ordenamiento con lista blanca
│   ├── dto/
│   │   ├── courses-query.dto.ts # Query DTO (level, page, limit, sortBy, order)
│   │   ├── create-course.dto.ts
│   │   └── update-course.dto.ts
│   └── entities/
│       └── course.entity.ts   # Entidad Course con relación OneToMany a Enrollments
├── students/                  # Módulo de Gestión de Estudiantes
│   ├── students.controller.ts
│   ├── students.module.ts
│   ├── students.service.ts
│   ├── dto/
│   │   ├── create-student.dto.ts
│   │   ├── filter-student.dto.ts
│   │   ├── update-status.dto.ts
│   │   └── update-student.dto.ts
│   ├── entities/
│   │   └── student.entity.ts  # Entidad Student (email único, OneToMany a Enrollments)
│   └── pipes/
│       └── parse-student-id.pipe.ts
└── enrollments/               # Módulo de Matrículas (Semana 6 · Sesión 12)
    ├── enrollments.controller.ts # GET /enrollments con búsqueda y filtros
    ├── enrollments.module.ts
    ├── enrollments.service.ts # QueryBuilder, JOINs, ILIKE parametrizado y paginación
    ├── dto/
    │   ├── create-enrollment.dto.ts
    │   ├── enrollments-query.dto.ts # Query DTO (search, studentId, courseId, activeOnly, page, limit)
    │   └── filter-enrollment.dto.ts
    ├── entities/
    │   └── enrollment.entity.ts # Entidad Enrollment (claves foráneas ManyToOne y UQ composite)
    └── pipes/
        └── parse-positive-int.pipe.ts
├── users/                     # Módulo de Persistencia y Gestión de Cuentas (Semana 8)
│   ├── users.controller.ts
│   ├── users.module.ts
│   ├── users.service.ts       # Hash con bcrypt, normalización y exclusión de passwordHash
│   ├── dto/
│   │   └── create-user.dto.ts # Validación estricta y normalización de correo
│   └── entities/
│       └── user.entity.ts     # Entidad User (email único, password_hash con select: false)
└── auth/                      # Módulo de Autenticación y Acceso Seguro (Semana 8)
    ├── auth.controller.ts     # POST /auth/register (201) y POST /auth/login (200)
    ├── auth.module.ts
    ├── auth.service.ts        # Coordinación de registro y comprobación con bcrypt.compare
    └── dto/
        └── login.dto.ts       # DTO para inicio de sesión con normalización de correo
```

---

## ⚙️ Requisitos y Variables de Entorno

### Requisitos previos
- **Node.js**: v18+ (recomendado LTS)
- **PostgreSQL**: v14+ en ejecución

### Configuración de `.env`
Copia `.env.example` a `.env` y configura las credenciales de tu base de datos:

```bash
cp .env.example .env
```

Variables requeridas en `.env`:
```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=coursehub
DB_USER=postgres
DB_PASSWORD=replace-with-your-local-password
JWT_SECRET=replace-with-a-long-random-local-secret
JWT_EXPIRES_IN=15m
CORS_ORIGINS=http://localhost:5173
```

---

## 🚀 Instalación y Ejecución

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar en modo desarrollo
npm run start:dev

# 3. Compilar para producción
npm run build

# 4. Ejecutar pruebas unitarias
npm test
```

---

## 📋 Catálogo de Endpoints y Parámetros

### 1. Cursos (`/courses`) · *Semana 6 Sesión 11*
Permite recuperar los cursos con paginación estable, filtro por nivel y ordenamiento seguro.

| Método | Endpoint | Parámetros Query Opcionales | Tipo / Rango | Valor por Defecto | Descripción |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/courses` | `page` | Integer $\ge 1$ | `1` | Número de página actual |
| `GET` | `/courses` | `limit` | Integer $[1, 50]$ | `10` | Cantidad de elementos por página |
| `GET` | `/courses` | `sortBy` | `'id' \| 'title' \| 'level'` | `'id'` | Campo de ordenamiento seguro |
| `GET` | `/courses` | `order` | `'ASC' \| 'DESC'` | `'ASC'` | Dirección del ordenamiento |
| `GET` | `/courses` | `level` | String | Ninguno | Filtro exacto por nivel (`beginner`, etc.) |
| `GET` | `/courses/:id` | - | - | - | Detalle de un curso específico (`200`, `404`) |
| `POST` | `/courses` | - | Body JSON | - | Registrar nuevo curso (`201`, `400`) |
| `PATCH` | `/courses/:id`| - | Body JSON | - | Actualizar curso (`200`, `404`) |
| `DELETE`| `/courses/:id`| - | - | - | Eliminar curso (`200`, `404`) |

#### Formato Estándar de Respuesta Paginada (`PaginatedResponse<T>`):
```json
{
  "items": [
    {
      "id": 1,
      "title": "Introducción a NestJS",
      "level": "beginner"
    }
  ],
  "meta": {
    "total": 12,
    "page": 1,
    "limit": 5,
    "totalPages": 3
  }
}
```

---

### 2. Matrículas (`/enrollments`) · *Semana 6 Sesión 12*
Permite consultar matrículas con sus relaciones precargadas (`Student` y `Course`), búsqueda por texto y combinación de filtros opcionales.

| Método | Endpoint | Parámetros Query Opcionales | Tipo / Regla | Valor por Defecto | Descripción |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/enrollments` | `search` | String | Ninguno | Búsqueda insensible a mayúsculas en nombre de estudiante o título de curso |
| `GET` | `/enrollments` | `studentId`| Integer $\ge 1$ | Ninguno | Filtra matrículas de un estudiante |
| `GET` | `/enrollments` | `courseId` | Integer $\ge 1$ | Ninguno | Filtra matrículas de un curso |
| `GET` | `/enrollments` | `activeOnly`| String (`"true" \| "false"`) | Ninguno | Filtra solo estudiantes activos (`student.isActive = true`) |
| `GET` | `/enrollments` | `page` | Integer $\ge 1$ | `1` | Número de página |
| `GET` | `/enrollments` | `limit` | Integer $[1, 50]$ | `10` | Límite por página (máx. 50) |
| `POST` | `/enrollments` | - | `{ studentId, courseId }` | - | Crear matrícula con validación de estudiante activo y no duplicidad (`201`, `400`, `404`, `409`) |
| `GET` | `/students/:studentId/enrollments` | - | - | - | Matrículas por estudiante |
| `GET` | `/courses/:courseId/enrollments` | - | - | - | Matrículas por curso |
| `DELETE`| `/enrollments/:id` | - | - | - | Cancelar matrícula (`200`, `404`) |

---

### 3. Estudiantes (`/students`)
| Método | Endpoint | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| `POST` | `/students` | Registrar nuevo estudiante (email único) | `201`, `400`, `409` |
| `GET` | `/students` | Listar estudiantes (filtros opcionales: `career`, `semester`, `isActive`) | `200` |
| `GET` | `/students/:id` | Obtener detalle de estudiante | `200`, `400`, `404` |
| `PATCH` | `/students/:id` | Actualizar datos de estudiante | `200`, `400`, `404`, `409` |
| `PATCH` | `/students/:id/status` | Actualizar estado (`isActive`) | `200`, `400`, `404` |
| `DELETE` | `/students/:id` | Eliminar estudiante (solo si está activo) | `200`, `400`, `404` |

---

### 4. Autenticación y Cuentas (`/auth`) · *Semana 8 · Avance de Etapa 3*
Gestiona la creación de cuentas persistentes y la validación segura de credenciales mediante bcrypt antes de la introducción de JWT.

| Método | Endpoint | Body JSON | Códigos HTTP | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | `{ "email": string, "password": string }` | `201`, `400`, `409` | Registra una cuenta. Hashea con bcrypt (`saltRounds=10`), normaliza el correo (`trim` + `lowercase`) y devuelve `{ id, email, createdAt }` sin exponer el hash. |
| `POST` | `/auth/login` | `{ "email": string, "password": string }` | `200`, `400`, `401` | Verifica credenciales mediante `bcrypt.compare`. Recupera el hash únicamente para la validación. Responde `401 Unauthorized` genérico (*"Credenciales inválidas"*) ante correo inexistente o contraseña incorrecta sin revelar la existencia del correo. |

---

## 🛡️ Principios de Seguridad y Calidad del Contrato

1. **Prevención de Inyección SQL en Ordenamiento:**
   - En TypeORM, los valores de los filtros se parametrizan automáticamente, pero los nombres de columna en cláusulas `ORDER BY` no pueden parametrizarse a nivel de driver SQL.
   - En `CoursesQueryDto` se aplica `@IsIn(['id', 'title', 'level'])`, rechazando cualquier columna inexistente o maliciosa con código `400 Bad Request`.
2. **Protección contra Descargas Masivas:**
   - Los parámetros `limit` están acotados con `@Max(50)` tanto en Cursos como en Matrículas, evitando ataques de denegación de servicio (DoS) por extracción de datasets masivos.
3. **Búsqueda Insensible y Segura con `QueryBuilder`:**
   - La búsqueda textual utiliza el operador `ILIKE :search` con parámetros vinculados (`{ search: '%...%' }`). Nunca se interpola texto directamente en la sentencia SQL.
   - La condición se agrupa entre paréntesis: `(student.name ILIKE :search OR course.title ILIKE :search)` para evitar que la precedencia del operador `OR` rompa los filtros `AND` subsiguientes.
4. **Semántica REST en Búsquedas Vacías:**
   - Cuando un filtro o búsqueda no produce coincidencias, la API responde `200 OK` con `items: []` y `total: 0`. El código `404 Not Found` se reserva exclusivamente para recursos individuales inexistentes (ej. `GET /courses/999`).
5. **Interpretación Estricta de Parámetros Booleanos:**
   - Dado que los query params viajan como cadenas de texto, `activeOnly` se valida como `@IsBooleanString()` y se evalúa estrictamente con `query.activeOnly === 'true'`. Esto evita el error común donde `Boolean("false")` evalúa a `true` en JavaScript.

---

## 🧪 Demostración Requerida (Semana 6 · Sesiones 11 y 12)

La colección oficial de Postman para esta etapa está disponible en:  
[`postman/CourseHub_API_Semana_6.postman_collection.json`](file:///c:/Users/kevin/OneDrive/Escritorio/Uleam/5to%20semestre/Aplicaciones%20para%20el%20Servidor%20Web%202026-2/coursehub-api/postman/CourseHub_API_Semana_6.postman_collection.json)

A continuación se detallan las pruebas con comandos cURL reproducibles:

### 1. Paginación de Cursos - Página 1
```bash
curl -i "http://localhost:3000/courses?page=1&limit=5&sortBy=title&order=ASC"
```
*Respuesta esperada:* `200 OK`, con 5 cursos en `items`, `meta.page = 1`, `meta.limit = 5` y `meta.totalPages`.

### 2. Paginación de Cursos - Página 2 (Comprobar No Repetición)
```bash
curl -i "http://localhost:3000/courses?page=2&limit=5&sortBy=title&order=ASC"
```
*Respuesta esperada:* `200 OK`, con los siguientes 5 cursos sin solapamiento ni repeticiones respecto a la página 1 gracias al orden determinista.

### 3. Filtro de Cursos por Nivel
```bash
curl -i "http://localhost:3000/courses?level=beginner&page=1&limit=10"
```
*Respuesta esperada:* `200 OK`, únicamente cursos con `level: "beginner"`, con el total correspondiente a este subconjunto en `meta.total`.

### 4. Búsqueda de Matrículas con Contexto Relacionado
```bash
curl -i "http://localhost:3000/enrollments?search=nest"
```
*Respuesta esperada:* `200 OK`, listado de matrículas donde el nombre del estudiante o el título del curso contiene "nest" (insensible a mayúsculas/minúsculas), incluyendo los objetos anidados completos de `student` y `course`.

### 5. Combinar Búsqueda, Estudiante Activo y Paginación
```bash
curl -i "http://localhost:3000/enrollments?search=Carlos&activeOnly=true&page=1&limit=5"
```
*Respuesta esperada:* `200 OK`, matrículas coincidentes que además pertenecen a estudiantes activos (`student.isActive = true`), paginadas a un máximo de 5 elementos.

### 6. Casos Límite y Validaciones de Seguridad (Respuestas 400 Bad Request)
```bash
# 6A: Página inválida (page = 0)
curl -i "http://localhost:3000/courses?page=0"

# 6B: Límite superior al permitido (limit = 200 > 50)
curl -i "http://localhost:3000/courses?limit=200"

# 6C: Intento de ordenamiento por campo arbitrario no permitido
curl -i "http://localhost:3000/courses?sortBy=password"

# 6D: activeOnly no booleano
curl -i "http://localhost:3000/enrollments?activeOnly=invalido"
```
*Respuesta esperada en todas:* `400 Bad Request` emitido por el `ValidationPipe` global con el arreglo de mensajes de error explicativos.

### 7. Búsqueda sin Resultados (Colección Vacía con 200 OK)
```bash
curl -i "http://localhost:3000/enrollments?search=termino_inexistente_xyz_123"
```
*Respuesta esperada:* `200 OK` con `{ "items": [], "meta": { "total": 0, "page": 1, "limit": 10, "totalPages": 0 } }` (no 404).

---

## 🧪 Demostración Requerida (Semana 8 · Avance de Etapa 3: Autenticación)

Colección oficial de Postman para esta etapa:  
[`postman/CourseHub_API_Semana_8.postman_collection.json`](file:///c:/Users/kevin/OneDrive/Escritorio/Uleam/5to%20semestre/Aplicaciones%20para%20el%20Servidor%20Web%202026-2/coursehub-api/postman/CourseHub_API_Semana_8.postman_collection.json)

### Secuencia de Verificación:

#### 1. Registro Válido (201 Created)
```bash
curl -i -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "estudiante@uleam.edu.ec", "password": "PasswordSeguro123"}'
```
*Respuesta esperada:* `201 Created` con `{ "id": 1, "email": "estudiante@uleam.edu.ec", "createdAt": "..." }` (sin hash).

#### 2. Registro Duplicado con Mayúsculas (409 Conflict)
```bash
curl -i -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "ESTUDIANTE@ULEAM.EDU.EC", "password": "PasswordSeguro123"}'
```
*Respuesta esperada:* `409 Conflict` (correo ya registrado debido a la normalización a minúsculas).

#### 3. Login Correcto (200 OK con Token JWT)
```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "estudiante@uleam.edu.ec", "password": "PasswordSeguro123"}'
```
*Respuesta esperada:* `200 OK` con `accessToken` firmado y datos seguros del usuario autenticado:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImVtYWlsIjoiZXN0dWRpYW50ZUB1bGVhbS5lZHUuZWMiLCJpYXQiOjE3Mjk5MDAwMDAsImV4cCI6MTcyOTkwMDkwMH0...",
  "user": {
    "id": 1,
    "email": "estudiante@uleam.edu.ec",
    "createdAt": "2026-10-20T19:35:00.000Z"
  }
}
```

> [!WARNING]
> **Seguridad de Tokens y Secretos:**
> - El `accessToken` es una credencial temporal (expiración configurada por defecto a `15m`).
> - **Nunca compartas ni versiones tokens reales ni el valor de `JWT_SECRET`**.
> - Un JWT está **firmado, no cifrado**: el payload (`sub`, `email`, `iat`, `exp`) es legible al decodificar Base64, por lo que nunca debe contener contraseñas, hashes ni información sensible.


#### 4. Login con Contraseña Incorrecta (401 Unauthorized)
```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "estudiante@uleam.edu.ec", "password": "ClaveIncorrecta"}'
```
*Respuesta esperada:* `401 Unauthorized` con mensaje genérico `{"message": "Credenciales inválidas"}`.

#### 5. Login con Correo Inexistente (401 Unauthorized)
```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "noexiste@uleam.edu.ec", "password": "PasswordSeguro123"}'
```
*Respuesta esperada:* `401 Unauthorized` con el **mismo** mensaje genérico `{"message": "Credenciales inválidas"}` sin revelar si el correo existe.

#### 6. Cuerpo Inválido en Registro o Login (400 Bad Request)
```bash
curl -i -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "no-es-correo", "password": "123"}'
```
*Respuesta esperada:* `400 Bad Request` validado antes de interactuar con la base de datos.

---

## 🧪 Demostración Requerida (Semana 9 · Sesiones 17 y 18: Tokens JWT y Protección de Rutas)

Colección oficial de Postman para esta etapa:  
[`postman/CourseHub_API_Semana_9.postman_collection.json`](file:///c:/Users/kevin/OneDrive/Escritorio/Uleam/5to%20semestre/Aplicaciones%20para%20el%20Servidor%20Web%202026-2/coursehub-api/postman/CourseHub_API_Semana_9.postman_collection.json)

### Pasos de la Demostración:

1. **Variables de Entorno sin Secretos Expuestos:**
   - En [.env.example](file:///c:/Users/kevin/OneDrive/Escritorio/Uleam/5to%20semestre/Aplicaciones%20para%20el%20Servidor%20Web%202026-2/coursehub-api/.env.example) se señalan `JWT_SECRET` y `JWT_EXPIRES_IN=15m`. El secreto real solo reside en `.env` local y tiene mínimo 32 caracteres.

2. **Registro de Cuenta de Práctica:**
```bash
curl -i -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "estudiante.jwt@uleam.edu.ec", "password": "PasswordSeguro123"}'
```
*Respuesta esperada:* `201 Created` sin exponer `passwordHash`.

3. **Login y Explicación del Payload:**
```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "estudiante.jwt@uleam.edu.ec", "password": "PasswordSeguro123"}'
```
*Respuesta esperada:* `200 OK` con `{ "accessToken": "...", "user": { "id": 1, "email": "estudiante.jwt@uleam.edu.ec", "createdAt": "..." } }`.  
*Estructura del Payload decodificado:* `{ "sub": 1, "email": "estudiante.jwt@uleam.edu.ec", "iat": 1729900000, "exp": 1729900900 }`. Contiene únicamente identidad mínima y marcas de tiempo; **no contiene secretos ni hash**.

4. **Consultar `GET /auth/me` con encabezado Bearer:**
```bash
curl -i http://localhost:3000/auth/me \
  -H "Authorization: Bearer <TU_ACCESS_TOKEN>"
```
*Respuesta esperada:* `200 OK` con `{ "id": 1, "email": "estudiante.jwt@uleam.edu.ec" }`.

5. **Consultar `GET /auth/me` sin token y con token alterado:**
```bash
# 5A: Sin encabezado Authorization
curl -i http://localhost:3000/auth/me

# 5B: Con token alterado / corrupto
curl -i http://localhost:3000/auth/me \
  -H "Authorization: Bearer token_falso_alterado.123"
```
*Respuesta esperada en ambos:* `401 Unauthorized`.

6. **Invocar Ruta de Negocio Protegida (`POST /courses`) sin Token:**
```bash
curl -i -X POST http://localhost:3000/courses \
  -H "Content-Type: application/json" \
  -d '{"title": "Curso Seguro", "level": "beginner"}'
```
*Respuesta esperada:* `401 Unauthorized` (el recurso no se crea y la base de datos no se altera).

7. **Invocar Ruta de Negocio Protegida con Token Válido:**
```bash
# 7A: Token válido y DTO correcto -> 201 Created
curl -i -X POST http://localhost:3000/courses \
  -H "Authorization: Bearer <TU_ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title": "Curso Seguro", "level": "beginner"}'

# 7B: Token válido pero DTO incorrecto -> 400 Bad Request
curl -i -X POST http://localhost:3000/courses \
  -H "Authorization: Bearer <TU_ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title": "", "level": "invalido"}'
```
*Demostración:* La autenticación (`JwtAuthGuard`) y la validación de negocio (`ValidationPipe`) actúan como capas independientes.

---

## 🔐 Autorización y Defensa en Profundidad (Semana 10 · Avance de Etapa 3)

### 1. Roles y Política de Acceso
La entidad `User` incorpora un rol controlado (`UserRole`: `student`, `teacher`, `admin`) con valor por defecto **`student`** (menor privilegio). El registro público (`POST /auth/register`) ignora cualquier rol externo y siempre asigna `student`.

| Ruta | Autenticación | Roles permitidos | Regla adicional |
| :--- | :---: | :--- | :--- |
| `POST /auth/register` | Pública | Todos | Crea cuenta con rol `student` |
| `POST /auth/login` | Pública | Todos | Rate limit: **5 intentos / minuto** (`429 Too Many Requests`) |
| `GET /auth/me` | JWT | Cualquier usuario autenticado | Devuelve `{ id, email, role }` |
| `POST /courses` | JWT | `teacher`, `admin` | Registra `createdByUserId` del actor |
| `PATCH /courses/:id` | JWT | `teacher`, `admin` | **Propiedad:** `teacher` solo modifica sus propios cursos; `admin` cualquiera (`403` en caso contrario) |
| `DELETE /courses/:id` | JWT | `admin` | Ruta exclusiva de administración (`403` para otros roles) |
| `GET /users` | JWT | `admin` | Ruta exclusiva de administración |
| `PATCH /users/:id/role` | JWT | `admin` | Permite promover/cambiar roles de cuentas |

### 2. Controles de Seguridad para API Pública
- **CORS restringido por entorno:** configurado en `main.ts` a partir de la variable `CORS_ORIGINS` (lista separada por comas, por defecto `http://localhost:5173`). No usa comodín `*`.
- **Rate Limiting (`@nestjs/throttler`):** límite global de 20 solicitudes/minuto y límite estricto en `POST /auth/login` de **5 intentos por minuto**, respondiendo `429 Too Many Requests` sin filtrar información de credenciales.
- **Requisito de HTTPS/TLS en producción:** **En producción esta API debe desplegarse obligatoriamente detrás de HTTPS/TLS** (proxy inverso, balanceador de carga o plataforma con terminación TLS) para evitar la interceptación de tokens Bearer y credenciales en tránsito. Todos los secretos (`JWT_SECRET`, credenciales de base de datos) deben residir únicamente en variables de entorno y nunca en el repositorio.

### 3. Casos de Demostración en `PATCH /courses/:id`
1. **Sin token** → `401 Unauthorized` (`JwtAuthGuard`).
2. **Token de `student`** → `403 Forbidden` (`RolesGuard`).
3. **Token de `teacher` ajeno** → `403 Forbidden` (regla de propiedad `createdByUserId`).
4. **Token de `teacher` propietario** → `200 OK`.
5. **Token de `admin`** → `200 OK`.

---

## 🏛️ Arquitectura Mantenible y Componentes Transversales (Semana 11 · Avance de Etapa 3)

### 1. Componentes Transversales (aplicados una sola vez)
- **Middleware de registro seguro (`src/common/middleware/request-logger.middleware.ts`):** registrado globalmente en `AppModule` (`forRoutes('*')`). Registra únicamente `method`, `path`, `status` y `durationMs` al finalizar la respuesta, sin exponer encabezados `Authorization`, tokens ni cuerpos sensibles.
- **Filter global de errores (`src/common/filters/http-error.filter.ts`):** registrado en `main.ts` con `app.useGlobalFilters(new HttpErrorFilter())`. Responde siempre con `{ statusCode, path, timestamp, message }` y en errores inesperados (`500`) oculta trazas y consultas internas.

### 2. Separación por Capas en `courses` (`PATCH /courses/:id`)
- **HTTP:** `src/courses/courses.controller.ts` (recibe parámetros con `ParseIntPipe`, valida `UpdateCourseDto`, aplica `JwtAuthGuard` y `RolesGuard` y delega al caso de uso).
- **Regla de negocio + propiedad:** `src/courses/use-cases/update-course.use-case.ts` (verifica existencia y propiedad del curso sin conocer rutas ni TypeORM).
- **Puerto (contrato pequeño):** `src/courses/ports/course.repository.ts` (`COURSE_REPOSITORY`, interfaz `CourseRepository` con `findById` y `save`).
- **Persistencia (adaptador TypeORM):** `src/courses/adapters/typeorm-course.repository.ts`, vinculado en `CoursesModule` mediante `{ provide: COURSE_REPOSITORY, useClass: TypeOrmCourseRepository }`.

---

## ✅ Pruebas Unitarias que Protegen Reglas (Semana 12 · Avance de Etapa 4)

### Comandos de Ejecución
```bash
# Ejecutar toda la suite de pruebas unitarias (sin PostgreSQL ni HTTP)
npm test

# Ejecutar pruebas con reporte de cobertura de líneas y ramas
npm run test:cov
```

### Alcance Cubierto (Arrange · Act · Assert)
- **Caso de uso con repositorio simulado (`src/courses/use-cases/update-course.use-case.spec.ts`):**
  - Actualización exitosa por docente propietario (`200`) y por administrador (`admin`).
  - Rechazo con `NotFoundException` (`404`) cuando el curso no existe (verificando que no se llama a `save`).
  - Rechazo con `ForbiddenException` (`403`) cuando otro docente o un curso sin propietario intenta modificarse sin permiso (verificando que no se llama a `save`).
- **Controlador con caso de uso simulado (`src/courses/courses.controller.spec.ts`):**
  - Verifica delegación exacta de `id`, `UpdateCourseDto` e identidad autenticada (`request.user`) hacia `UpdateCourseUseCase`.
  - Confirma que los errores (`ForbiddenException`, `NotFoundException`) se propagan sin convertirse en falsos `200`.
- **Reglas de integridad y componentes transversales:**
  - `src/enrollments/enrollments.service.spec.ts`: estudiante inactivo (`400`), matrícula duplicada (`409`) y recurso inexistente (`404`).
  - `src/auth/guards/roles.guard.spec.ts`, `src/common/filters/http-error.filter.spec.ts` y `src/common/middleware/request-logger.middleware.spec.ts`.

---

## 🚀 Pruebas de Integración E2E y Automatización CI (Semana 13 · Avance de Etapa 4)

### 1. Entorno Exclusivo de Pruebas (`.env.test`)
Las pruebas E2E se ejecutan con `NODE_ENV=test` y utilizan una base de datos dedicada (`coursehub_test`), independiente de la base de desarrollo (`coursehub_db`). Copia la plantilla antes de ejecutar localmente:
```bash
cp .env.test.example .env.test
```
Entre cada prueba, `test/app.e2e-spec.ts` limpia las tablas con `TRUNCATE ... RESTART IDENTITY CASCADE`, asegurando que el conjunto sea **100 % repetible** y no dependa de datos manuales.

### 2. Verificaciones Locales Completas
```bash
# 1. Análisis estático (lint)
npm run lint

# 2. Pruebas unitarias aisladas
npm test

# 3. Pruebas E2E contra PostgreSQL de pruebas (coursehub_test)
npm run test:e2e

# 4. Compilación de producción
npm run build
```

### 3. Automatización en GitHub Actions (`.github/workflows/quality.yml`)
En cada `push` y `pull_request`, GitHub Actions levanta un servicio limpio de PostgreSQL (`coursehub_test`) y ejecuta en orden:
1. `npm ci` (instalación reproducible desde `package-lock.json`)
2. `npm run lint`
3. `npm test`
4. `npm run test:e2e`
5. `npm run build`

---

## 📄 Contrato OpenAPI, Versionado `v1` e Integración Verificable (Semana 14 · Avance de Etapa 4)

### 1. Documentación Swagger / OpenAPI (`/docs`)
- Configurada en `src/common/swagger/swagger.config.ts` e inicializada en `src/main.ts` **después** de activar el versionado URI para que el contrato coincida exactamente con las rutas reales (`/v1/...`).
- Disponible únicamente fuera de producción (`NODE_ENV !== 'production'`):
  - Interfaz interactiva Swagger UI: `http://localhost:3000/docs`
  - Especificación OpenAPI JSON: `http://localhost:3000/docs-json`
- Describe recursos (`Auth`, `Courses`, `Users`, `Students`, `Enrollments`), DTOs de entrada/consulta, esquemas de respuesta (sin exponer `passwordHash` ni detalles internos) y el contrato uniforme de errores (`ErrorResponseDto`).
- Todas las rutas protegidas documentan autenticación **Bearer JWT** (`@ApiBearerAuth()`) y las respuestas de error `401 Unauthorized` y `403 Forbidden`.

### 2. Política de Versionado Explícito (`/v1`)
- La API utiliza **versionado por URI** (`VersioningType.URI`, versión por defecto `'1'` y `version: '1'` explícito en los controladores).
- Todas las rutas públicas y protegidas se exponen bajo el prefijo `/v1` (por ejemplo: `POST /v1/auth/register`, `POST /v1/auth/login`, `GET /v1/auth/me`, `GET /v1/courses`, `POST /v1/courses`, `PATCH /v1/courses/:id`).
- **Política de evolución:**
  - Los cambios retrocompatibles (campos opcionales nuevos, nuevos endpoints o filtros opcionales) se incorporan dentro de `v1`.
  - Los cambios incompatibles (eliminación/renombrado de campos, cambio de semántica o códigos de respuesta) requerirán introducir una nueva versión explícita (`/v2/...`) sin romper silenciosamente los consumidores de `v1`.

### 3. Colección de Postman con Variables Seguras
- Colección: `postman/CourseHub_API_Semana_14.postman_collection.json`
- Plantilla de entorno segura: `postman/CourseHub_Local.postman_environment.example.json`
- **Sin secretos en el repositorio:** variables como `accessToken`, `teacherAccessToken`, `userPassword` y `teacherPassword` permanecen vacías en los archivos versionados y se completan únicamente en el entorno local de Postman.

### 4. Secuencia de Demostración Local
1. Instalar dependencias y levantar la API en desarrollo:
   ```bash
   npm install
   npm run start:dev
   ```
2. Abrir `http://localhost:3000/docs` y verificar que las rutas muestran el prefijo `/v1/`, el esquema Bearer JWT y las respuestas `400`, `401`, `403`, `404` y `409`.
3. Importar en Postman la colección `postman/CourseHub_API_Semana_14.postman_collection.json` y la plantilla `postman/CourseHub_Local.postman_environment.example.json` (configurando tus credenciales locales en memoria).
4. Ejecutar en orden las carpetas de la colección:
   - **0. Contrato OpenAPI:** valida `GET /docs-json`.
   - **1. Registro e Inicio de Sesión:** `POST /v1/auth/register` (`201`), `POST /v1/auth/login` (`200`, guarda `{{accessToken}}`) y `GET /v1/auth/me` (`200`).
   - **2. Lectura Pública de Recurso:** `GET /v1/courses` (`200`).
   - **3. Operación Protegida y Autorización:** verifica `401` sin token, `403` con rol `student`, `201` al crear curso con rol `teacher`/`admin` y `200` al actualizarlo como propietario.

---

## 🐳 Producción Reproducible, Carga Básica y Extensión WebSocket (Semana 15 · Avance de Etapa 4)

### 1. Imagen Docker Multietapa y Preparación de Producción
- **`Dockerfile` multietapa:**
  - Etapa `build` (`node:22`): instala dependencias con `npm ci` y compila TypeScript a `dist/` mediante `npm run build`.
  - Etapa `runtime` (`node:22-slim`): establece `NODE_ENV=production`, instala únicamente dependencias de producción (`npm ci --omit=dev`), copia solo `dist/`, ejecuta bajo usuario no privilegiado (`USER node`) e incluye `HEALTHCHECK` contra `GET /v1/health`.
- **`.dockerignore`:** excluye `node_modules`, `dist`, `.git`, `.env*`, `coverage`, `postman` y `test` para evitar incluir secretos o artefactos innecesarios en la imagen.
- **Esquema en producción con migraciones de TypeORM:** en `NODE_ENV=production`, `synchronize` permanece en `false` y TypeORM ejecuta automáticamente la migración idempotente `src/database/migrations/1740000000000-InitialSchema.ts` (`migrationsRun: true`), garantizando arranque limpio sobre una base PostgreSQL nueva.
- **Ruta de salud (`GET /v1/health`):** implementada en `src/health/health.controller.ts` (exenta de rate limiting con `@SkipThrottle()`), verifica conectividad con PostgreSQL (`SELECT 1`) y responde `200 OK` (`{ status: "ok", database: "up", timestamp }`) o `503 Service Unavailable` sin exponer detalles internos.

### 2. Variables de Entorno Externas (Sin Secretos en el Repositorio)
Todas las variables son validadas al arranque mediante `Joi` en `src/app.module.ts`. Nunca se incluyen valores reales en `Dockerfile`, `docker-compose.yml` ni en el repositorio (`.env`, `.env.test` y `.env.docker` están ignorados en `.gitignore`).

| Variable | Requerida | Valor por defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | No | `development` | Entorno de ejecución (`development`, `test`, `production`) |
| `PORT` | No | `3000` | Puerto HTTP de la API |
| `DB_HOST` | Sí | — | Host de PostgreSQL (`localhost` en local, `db` en Docker Compose) |
| `DB_PORT` | No | `5432` | Puerto de PostgreSQL |
| `DB_NAME` | Sí | — | Nombre de la base de datos |
| `DB_USER` | Sí | — | Usuario de PostgreSQL |
| `DB_PASSWORD` | Sí | — | Contraseña de PostgreSQL (inyectada externamente) |
| `JWT_SECRET` | Sí | — | Secreto de firma JWT (mínimo 32 caracteres, inyectado externamente) |
| `JWT_EXPIRES_IN` | No | `15m` | Tiempo de expiración del token Bearer |
| `CORS_ORIGINS` | No | `http://localhost:5173` | Lista de orígenes permitidos separados por coma (sin comodín `*`) |
| `THROTTLE_TTL_MS` | No | `60000` | Ventana de rate limiting global en milisegundos |
| `THROTTLE_LIMIT` | No | `20` | Máximo de solicitudes globales por ventana |

### 3. Guía Reproducible con Docker y Docker Compose
```bash
# 1. Crear archivo externo de configuración desde la plantilla (sin secretos reales en Git)
cp .env.docker.example .env.docker
# Edita .env.docker y define DB_PASSWORD y JWT_SECRET (>= 32 caracteres)

# 2. (Opcional) Construir únicamente la imagen Docker multietapa
docker build -t coursehub-api:v1 .

# 3. Levantar PostgreSQL 16 + CourseHub API en modo producción
docker compose --env-file .env.docker up --build -d

# 4. Comprobar salud del servicio y flujo principal
curl -i http://localhost:3000/v1/health
curl -i http://localhost:3000/v1/courses
curl -i -X POST http://localhost:3000/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "demo.docker@uleam.edu.ec", "password": "PasswordSeguro123"}'

# 5. Detener y limpiar contenedores (agrega -v para borrar también el volumen de datos)
docker compose --env-file .env.docker down
```

### 4. Prueba de Carga Básica y Observaciones
- Script reproducible sin dependencias externas: `scripts/load-test.mjs` (ejecutable con `npm run load:test`, restringido por seguridad a hosts locales salvo `ALLOW_EXTERNAL=true` en entorno autorizado).
- Reporte completo con hipótesis, métricas (`p50`, `p95`, `p99`, RPS, distribución `200`/`429`) y conclusiones en **`docs/load-test-report.md`**.
- **Hallazgo clave:** Con `THROTTLE_LIMIT=20` por defecto, la API permite exactamente 20 respuestas `200 OK` y bloquea el excedente con `429 Too Many Requests` sin errores `5xx`. En ensayo controlado (`THROTTLE_LIMIT=10000`, 5 trabajadores, 5 s), la ruta protegida `GET /v1/auth/me` reflejó el costo esperado de validar la firma JWT frente a `GET /v1/courses`. Esta prueba básica mide comportamiento local observado y **no certifica escalabilidad en producción**.

### 5. Extensión Tecnológica Mínima: WebSocket (`/courses`)
- **Opción elegida (única):** **WebSocket con Socket.IO** (`@nestjs/websockets` + `@nestjs/platform-socket.io`), implementado en `src/courses/gateways/courses.gateway.ts`.
- **Alcance deliberadamente acotado:**
  - Expone un único namespace (`/courses`) de solo lectura para notificaciones en tiempo real.
  - Emite un único evento (`course.created`) con payload mínimo `{ id, title, level, createdByUserId, timestamp }` cada vez que `CoursesService.create()` persiste un curso creado mediante `POST /v1/courses`.
  - **Protección JWT en el handshake:** reutiliza `JwtService` de `AuthModule` para verificar el token enviado en `handshake.auth.token` o en el encabezado `Authorization: Bearer <token>`. Si falta o es inválido, emite `auth_error` y desconecta inmediatamente al cliente (`client.disconnect(true)`).
  - **Justificación técnica del límite:** todas las operaciones de escritura, validación de DTOs, autorización RBAC, rate limiting y contrato OpenAPI permanecen centralizadas en la API REST (`/v1`). El WebSocket resuelve únicamente la entrega inmediata de notificaciones sin duplicar reglas de negocio ni introducir complejidad de clúster/brokers.
- **Pruebas y evidencia automatizada:**
  - Pruebas unitarias: `src/courses/gateways/courses.gateway.spec.ts` y `src/courses/courses.service.spec.ts`.
  - Prueba de integración real con `socket.io-client`: `src/courses/gateways/courses.gateway.integration.spec.ts` (verifica rechazo sin JWT y entrega real de `course.created` a cliente autenticado).
  - Prueba E2E completa (REST + PostgreSQL + WebSocket): `test/app.e2e-spec.ts`.
- **Demostración manual en vivo:**
  ```bash
  # Terminal 1: Suscribirse al canal /courses con un token JWT válido obtenido en POST /v1/auth/login
  ACCESS_TOKEN="<TU_ACCESS_TOKEN>" npm run ws:demo

  # Terminal 2: Crear un curso con rol teacher o admin y observar el evento course.created en Terminal 1
  curl -i -X POST http://localhost:3000/v1/courses \
    -H "Authorization: Bearer <TEACHER_ACCESS_TOKEN>" \
    -H "Content-Type: application/json" \
    -d '{"title": "Taller Tiempo Real", "level": "intermediate"}'
  ```






