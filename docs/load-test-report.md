# Reporte de Prueba de Carga Básica · CourseHub API (Semana 15 · Sesión 30)

## 1. Hipótesis y Límites Seguros

- **Hipótesis:** Bajo una carga controlada de **5 trabajadores concurrentes** durante **3 a 5 segundos** en entorno local autorizado (`127.0.0.1`):
  1. Con la configuración de seguridad por defecto (`THROTTLE_LIMIT=20` req/min), el `ThrottlerGuard` global permitirá exactamente 20 solicitudes exitosas (`200 OK`) y bloqueará el excedente con `429 Too Many Requests` sin generar errores `5xx` ni caídas de conexión.
  2. Con el límite ampliado exclusivamente para medición local (`THROTTLE_LIMIT=10000`), tanto la ruta pública (`GET /v1/courses`) como la ruta protegida con Bearer JWT (`GET /v1/auth/me`) mantendrán latencias estables sin errores de red ni `5xx`, mostrando la ruta protegida un costo adicional moderado atribuible a la verificación criptográfica del JWT.
- **Límites de seguridad del script (`scripts/load-test.mjs`):**
  - Restringido por defecto a hosts locales (`localhost`, `127.0.0.1`, `::1`).
  - Concurrencia máxima acotada a `50` y duración máxima a `60000 ms`.
  - Nunca se ejecuta contra entornos externos o de terceros sin autorización explícita.

---

## 2. Entorno de Medición

- **Fecha:** 2026-11-30
- **Sistema operativo:** Windows x64 (entorno local autorizado `127.0.0.1`)
- **Herramienta:** `scripts/load-test.mjs` (cliente HTTP nativo `fetch` + `performance.now()`)
- **Alcance técnico de esta corrida:** Se midió el *pipeline* completo de NestJS (`VersioningType.URI`, `ValidationPipe`, `HttpErrorFilter`, `ThrottlerGuard`, `JwtAuthGuard` + `Passport`) compilado desde `dist/`. En esta máquina el daemon de Docker/PostgreSQL estaba detenido, por lo que el repositorio de `courses` respondió desde memoria para esta corrida base; al ejecutar contra el entorno Docker Compose (`API + PostgreSQL 16`), se añade el tiempo de red local e I/O de base de datos.

---

## 3. Resultados Observados

| Escenario | Ruta | Autenticación | `THROTTLE_LIMIT` | Concurrencia / Duración | Total req | Req/seg | Códigos HTTP | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Errores de red |
| :--- | :--- | :---: | :---: | :---: | ---: | ---: | :--- | ---: | ---: | ---: | ---: | ---: |
| **1. Protección activa** | `GET /v1/courses` | Pública | `20` | 5 / 3 s | 14,381 | 4,792.73 | `200`: 20<br>`429`: 14,361 | 0.85 | 1.93 | 3.87 | 32.62 | 0 |
| **2. Ruta pública** | `GET /v1/courses` | Pública | `10000` | 5 / 5 s | 13,625 | 2,724.08 | `200`: 10,000<br>`429`: 3,625 | 1.68 | 3.25 | 4.34 | 15.96 | 0 |
| **3. Ruta protegida** | `GET /v1/auth/me` | Bearer JWT | `10000` | 5 / 5 s | 10,165 | 2,032.16 | `200`: 10,000<br>`429`: 165 | 1.95 | 5.14 | 9.89 | 52.18 | 0 |

---

## 4. Observaciones y Conclusiones Técnicas

1. **Verificación del control de abuso (`ThrottlerGuard`):** En el Escenario 1, la API respondió `200 OK` exactamente a las primeras **20** solicitudes y rechazó las **14,361** restantes con `429 Too Many Requests` (sin ningún `500` ni corte de socket). Esto valida la defensa en profundidad antes de que una ráfaga llegue a la base de datos.
2. **Costo observable de la autenticación JWT:** Comparando los escenarios 2 y 3 en condiciones equivalentes (5 trabajadores, 5 segundos), la ruta protegida `GET /v1/auth/me` presentó una reducción de ~25 % en throughput (`2,032` vs `2,724 req/s`) y un aumento en la latencia `p95` (`5.14 ms` vs `3.25 ms`), lo cual corresponde al trabajo esperado de verificación criptográfica del token Bearer en cada solicitud.
3. **Diferencia entre medición básica y garantía de escalabilidad:** Estos resultados solo reflejan el comportamiento observado en una máquina local bajo 5 conexiones concurrentes y sin contención real de disco/red de PostgreSQL. **No certifican capacidad productiva ni alta disponibilidad**; para proyectar carga real se requiere repetir la medición contra el stack completo (`docker compose`) con datos realistas, índices auditados y monitoreo de CPU/memoria/conexiones de PostgreSQL.

---

## 5. Cómo Reproducir contra Docker Compose (API + PostgreSQL)

1. Levantar la pila completa con límite temporal ampliado solo para el ensayo local:
   ```bash
   cp .env.docker.example .env.docker
   # Ajusta DB_PASSWORD y JWT_SECRET en .env.docker
   THROTTLE_LIMIT=10000 docker compose --env-file .env.docker up --build -d
   ```
2. Ejecutar la prueba sobre la ruta pública:
   ```bash
   BASE_URL=http://127.0.0.1:3000 TARGET_PATH=/v1/courses CONCURRENCY=5 DURATION_MS=10000 npm run load:test
   ```
3. Ejecutar la prueba sobre la ruta protegida (usando un token obtenido de `POST /v1/auth/login`):
   ```bash
   BASE_URL=http://127.0.0.1:3000 TARGET_PATH=/v1/auth/me AUTH_TOKEN="<TU_JWT>" CONCURRENCY=5 DURATION_MS=10000 npm run load:test
   ```
4. Restaurar `THROTTLE_LIMIT=20` al finalizar el ensayo.
