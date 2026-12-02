# Cafetería UTP - Sistema de Pedidos, Ticket Digital y Gestión del Servicio TI (ITIL 4)

[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Java-25-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![ITIL 4](https://img.shields.io/badge/ITIL-4%20Aligned-141413)](https://www.axelos.com/)
[![WCAG 2.1 AA](https://img.shields.io/badge/WCAG%202.1-AA-15803D)](https://www.w3.org/WAI/WCAG21/quickref/)

Sistema web **Full-Stack** desarrollado como proyecto final del curso **Gestión del Servicio TI** para la operación integral de la **Cafetería UTP (Sede Piura)**. Integra gestión de pedidos en línea sin colas, emisión de boletos digitales con código QR (ISO/IEC 18004) y PIN de entrega, control de inventario y prácticas formales de **ITIL 4** con **Segregación de Funciones (SoD)** entre cuatro roles operativos.

---

## Tabla de Contenidos

1. [Visión General y Arquitectura](#visión-general-y-arquitectura)
2. [Prácticas de Gestión del Servicio TI (ITIL 4)](#prácticas-de-gestión-del-servicio-ti-itil-4)
3. [Segregación de Funciones (Roles y Permisos)](#segregación-de-funciones-roles-y-permisos)
4. [Seguridad, Integridad y Experiencia de Usuario](#seguridad-integridad-y-experiencia-de-usuario)
5. [Requisitos del Sistema](#requisitos-del-sistema)
6. [Puesta en Marcha](#puesta-en-marcha)
7. [Credenciales de Acceso (Usuarios Semilla)](#credenciales-de-acceso-usuarios-semilla)
8. [Configuración y Variables de Entorno](#configuración-y-variables-de-entorno)
9. [Estructura del Proyecto](#estructura-del-proyecto)
10. [Documentación de la API (Swagger UI)](#documentación-de-la-api-swagger-ui)
11. [Pruebas Automatizadas y Postman](#pruebas-automatizadas-y-postman)
12. [Resolución de Problemas Frecuentes (FAQ)](#resolución-de-problemas-frecuentes-faq)

---

## Visión General y Arquitectura

El sistema adopta una arquitectura desacoplada en tres capas contenedorizadas mediante Docker Compose, con proxy inverso en Nginx (`/api/` y stream SSE `/api/eventos`) para operar tanto en entorno local como desde dispositivos móviles en red local (LAN).

```text
+----------------------------------+    HTTP/JSON + JWT + SSE (/api)    +----------------------------------+
|    FRONTEND ANGULAR 22 + NGINX   | ---------------------------------> |     BACKEND SPRING BOOT 4.1      |
|  (Signals, 16 Componentes, PWA)  | <--------------------------------- |  (REST, Spring Security, ITIL 4) |
|      http://localhost:4200       |                                    |      http://localhost:8080       |
+----------------------------------+                                    +----------------+-----------------+
                                                                                         |
                                                                               JPA / Hibernate + Locks
                                                                                         |
                                                                                         v
                                                                        +----------------------------------+
                                                                        |            MYSQL 8.4             |
                                                                        |          (cafeteria_db)          |
                                                                        |          localhost:3306          |
                                                                        +----------------------------------+
```

### Ciclo de Vida Operativo del Pedido

```text
ESTUDIANTE emite orden
   |
   +--> Pago UTP Pay (HMAC firmado en servidor -> PAGADO)
   +--> Pago manual (PENDIENTE) --> RECEPCIONISTA valida o rechaza pago
                                          |
                                          v
                        COCINA (KDS): NUEVO -> EN_PREPARACION -> LISTO
                                          |
                                          v
                   RECEPCIONISTA (Barra): Valida QR o PIN -> ENTREGADO
                                          |
                                          v
                     ESTUDIANTE: Calificación CSAT (1-5) y Puntos UTP
```

---

## Prácticas de Gestión del Servicio TI (ITIL 4)

| Práctica ITIL 4 | Implementación en el Sistema |
| :--- | :--- |
| **Gestión de Niveles de Servicio (SLM)** | Timestamps reales en cada estado del pedido (`fechaCreacion`, `fechaPreparacion`, `fechaListo`, `fechaEntrega`, `fechaCancelacion`). Dashboard de KPIs con porcentaje de cumplimiento de SLA de preparación (meta menor o igual a 10 min), tiempo promedio en cocina, *Lead Time*, disponibilidad del servicio (pausas de cocina), tasa de cancelación y satisfacción CSAT. |
| **Gestión de Incidentes** | Entidad independiente `Incidencia` con múltiples tickets por pedido. Cálculo automático de prioridad (**P1 a P4**) mediante matriz **Impacto x Urgencia**, objetivos SLA por prioridad (P1: 10m, P2: 20m, P3: 60m, P4: 240m), estados (`ABIERTA`, `EN_INVESTIGACION`, `ESCALADA`, `RESUELTA`, `CERRADA`), cálculo automático de **MTTR** y verificación de cumplimiento de SLA. |
| **Gestión de Problemas (KEDB)** | Base de Errores Conocidos (`ProblemaConocido`) con causa raíz y soluciones temporales (*workarounds*). Vinculación automática de incidentes recurrentes y aplicación de *workaround* en un clic desde la Mesa de Ayuda. |
| **Gestión de Solicitudes de Servicio** | Diferenciación formal entre **Incidentes** (fallo del servicio) y **Solicitudes de Servicio** (boleta/factura, reserva grupal para eventos universitarios, sugerencias de menú). |
| **Habilitación del Cambio y Auditoría** | Registro automático en `auditoria_eventos` de cambios en precios, stock, disponibilidad de platos, pausas/reanudaciones de cocina, validación/rechazo de pagos, cancelaciones, gestión de usuarios e incidencias. Consulta paginada por entidad y exportación a CSV. |

---

## Segregación de Funciones (Roles y Permisos)

Para garantizar el principio de **Mínimo Privilegio** y prevenir fraude interno o errores operativos, los permisos se aplican en tres capas: rutas HTTP (`SecurityConfig`), reglas de transición (`PedidoService` / `ItilController`) e interfaz de usuario (Angular).

| Capacidad | `ESTUDIANTE` | `RECEPCIONISTA` | `COCINA` | `CAFETERIA` (Admin) |
| :--- | :---: | :---: | :---: | :---: |
| Emitir pedidos propios, pagar y acumular Puntos UTP | Sí | No | No | No |
| Ver pedidos de todos los clientes | Solo propios | Todos | Solo `PAGADO` | Todos |
| Confirmar o rechazar pagos manuales (`estadoPago`) | No | Sí | No | Sí |
| Avanzar comandas (`NUEVO -> EN_PREPARACION -> LISTO`) | No | No | Sí | Sí |
| Validar entrega por QR o PIN (`LISTO -> ENTREGADO`) | No | Sí | No | Sí |
| Cancelar pedidos activos | Solo `NUEVO` propio | Sí | No | Sí |
| Pausar o reanudar recepción de cocina | No | No | Sí | Sí |
| Marcar plato como agotado / habilitar disponibilidad | No | No | Sí | Sí |
| Consultar arqueo y recaudación del día | No | Sí | No | Sí |
| Mesa de Ayuda ITIL (investigar, resolver, escalar) | Solo propios | Nivel 1 | No | Nivel 2 |
| Gestionar Base KEDB, KPIs SLM y Log de Auditoría | No | Lectura KEDB | No | Sí |
| CRUD de productos/precios, Kardex y CRUD de usuarios | No | No | No | Sí |

---

## Seguridad, Integridad y Experiencia de Usuario

- **Autenticación y Autorización:** JWT Bearer firmado con HMAC-SHA256, contraseñas hasheadas con BCrypt y manejador `AccessDeniedHandler` que retorna respuestas JSON `403` descriptivas.
- **Integridad de Pagos y Precios:** Los precios de platos, adicionales (`CatalogoExtras`), descuentos Combo UTP y canje de Puntos UTP se calculan exclusivamente en el servidor. Los pagos directos `UTPPAY-` requieren autorización previa firmada criptográficamente (`POST /api/pagos/autorizar`).
- **Control de Concurrencia:** Bloqueo optimista (`@Version` en `Producto`) y pesimista (`PESSIMISTIC_WRITE`) para evitar sobreventa de stock y doble canje simultáneo de puntos, devolviendo `409 Conflict` ante colisiones.
- **Validaciones de Negocio:** Consolidación de ítems duplicados antes de aplicar el límite de 10 unidades por producto, bloqueo de eliminación física en pedidos `ENTREGADO`, reposición automática de stock ante cancelaciones y validación antifraude de códigos de operación.
- **Tiempo Real y Paginación:** Flujo **SSE (Server-Sent Events)** para actualizar comandas, monitor de barra, cocina, stock e incidencias en vivo; paginación real en SQL (`Pageable`) para historial, Kardex y auditoría.
- **Accesibilidad y Diseño Responsive:** Cumplimiento de contraste **WCAG 2.1 AA** en modo claro y oscuro, diseño adaptable móvil (barra de navegación inferior y ticket deslizable), *skeleton loaders*, notificaciones del navegador, soporte `prefers-reduced-motion` y micro-interacciones fluidas.

---

## Requisitos del Sistema

### Opción recomendada (Docker)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (incluye Docker Compose).

### Opción desarrollo local (sin Docker)
1. [Git](https://git-scm.com/)
2. [Java OpenJDK 25](https://jdk.java.net/25/) (no requiere instalar Maven; se incluye `mvnw` / `mvnw.cmd`).
3. [Node.js](https://nodejs.org/) v20 LTS o v22 LTS + npm.
4. MySQL 8.x (o XAMPP con el módulo MySQL activo en el puerto `3306`).

---

## Puesta en Marcha

### 1. Clonar el repositorio

```bash
git clone https://github.com/Alen-joestar/CafeteriaUTP.git
cd CafeteriaUTP
```

### 2. Opción A - Ejecución con Docker Compose (Recomendada)

Construye y levanta **MySQL 8.4**, **Backend Spring Boot** (`:8080`) y **Frontend Angular + Nginx** (`:4200`) en un solo comando:

```bash
docker compose up -d --build
```

Comandos útiles para el uso diario sin reconstruir innecesariamente:

```bash
# Detener contenedores liberando RAM (conserva imágenes y datos de MySQL)
docker compose stop

# Reanudar contenedores en segundos sin recompilar
docker compose start

# Ver estado de los servicios
docker compose ps

# Detener y eliminar contenedores (conserva el volumen de base de datos)
docker compose down
```

- **Aplicación Web:** `http://localhost:4200`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`

### 3. Opción B - Ejecución Local (Desarrollo)

1. Iniciar **MySQL** en el puerto `3306`. La base `cafeteria_db`, las tablas y los datos semilla se crean automáticamente al arrancar el backend.
2. Iniciar el **Backend** (Terminal 1):
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
3. Iniciar el **Frontend** (Terminal 2, usa `proxy.conf.json` hacia `http://localhost:8080`):
   ```powershell
   cd frontend
   npm install
   npm start
   ```

---

## Credenciales de Acceso (Usuarios Semilla)

Al iniciar por primera vez, `BootstrapData` crea automáticamente 4 cuentas (una por rol), 11 productos iniciales y 2 registros en la base KEDB:

| Rol | Código | Correo | Contraseña | Función Principal |
| :--- | :--- | :--- | :--- | :--- |
| **`CAFETERIA`** (Admin) | `ADMIN` | `admin@cafeteria.local` | `CafeAdmin2026` | Control total, CRUD productos/usuarios, KEDB, KPIs SLM y Auditoría. |
| **`RECEPCIONISTA`** | `RECEP01` | `recepcion@cafeteria.local` | `CafeAdmin2026` | Validación de pagos, entrega QR/PIN, arqueo del día e Incidencias N1. |
| **`COCINA`** | `COCINA01` | `cocina@cafeteria.local` | `CafeAdmin2026` | Tablero KDS (solo pagadas), pausa de cocina y marcar platos agotados. |
| **`ESTUDIANTE`** | `U2303001` | `u2303001@utp.edu.pe` | `CafeAdmin2026` | Pedidos, pagos, QR/PIN, Puntos UTP, calificación CSAT y tickets ITIL. |

> **Nota:** En el modal de inicio de sesión se puede activar un selector de acceso rápido haciendo doble clic sobre el título **"Acceso Universitario UTP"**. También es posible registrar nuevos estudiantes desde la pestaña **Crear Cuenta Estudiante**.

---

## Configuración y Variables de Entorno

El archivo `backend/src/main/resources/application.properties` viene preconfigurado para ejecución local y se sobreescribe automáticamente en `docker-compose.yml` o mediante variables de entorno:

| Variable | Descripción | Valor por defecto |
| :--- | :--- | :--- |
| `DB_HOST` | Host del servidor MySQL | `localhost` |
| `DB_PORT` | Puerto de MySQL | `3306` |
| `DB_NAME` | Nombre de la base de datos | `cafeteria_db` |
| `DB_USERNAME` | Usuario de base de datos | `root` |
| `MYSQL_PASSWORD` | Contraseña de MySQL | *(vacía en local)* |
| `CAFETERIA_ADMIN_PASSWORD` | Contraseña inicial de cuentas semilla | `CafeAdmin2026` |
| `JWT_SECRET` | Clave secreta HMAC-SHA256 (JWT y pagos) | Configurada en `application.properties` |

---

## Estructura del Proyecto

```text
CafeteriaUTP/
├── backend/                     # Servidor Spring Boot 4.1 (Java 25)
│   ├── src/main/java/com/utp/cafeteria/
│   │   ├── config/              # SecurityConfig, GlobalExceptionHandler, OpenApiConfig, BootstrapData
│   │   ├── controller/          # Auth, Catalogo, Evento, Itil, Pago, Pedido, Preferencia, Producto, Usuario
│   │   ├── model/               # Pedido, Producto, Usuario, Incidencia, ProblemaConocido, AuditoriaEvento, DTOs
│   │   ├── repository/          # Repositorios JPA con paginación SQL y bloqueos PESSIMISTIC_WRITE
│   │   ├── security/            # JwtService y JwtAuthenticationFilter
│   │   └── service/             # Pedido, Producto, Usuario, Incidencia, ItilMetricas, Auditoria, PasarelaPago, SSE
│   ├── src/test/                # Suite de 40 pruebas unitarias e integración (JUnit 5 + H2 + MockMvc)
│   ├── Dockerfile               # Build multi-etapa (Maven -> Eclipse Temurin 25 JRE)
│   └── pom.xml
├── frontend/                    # Aplicación Web Angular 22 (Arquitectura Modular)
│   ├── src/app/
│   │   ├── components/          # 16 componentes (Catálogo, Ticket, Mis Pedidos, Admin, SLM, Incidencias, Auditoría, Modales)
│   │   ├── models/              # Interfaces TypeScript (Pedidos, ITIL 4, SLM, KEDB, Auditoría)
│   │   ├── services/            # ApiService (/api), EventosService (SSE) e Interceptor JWT
│   │   ├── state/               # CafeteriaStore (estado centralizado con Signals y permisos por rol)
│   │   └── utils/               # Lógica pura y pruebas unitarias de precios, combos y SLA
│   ├── Dockerfile               # Build multi-etapa (Node 22 -> Nginx Alpine)
│   ├── nginx.conf               # SPA fallback + proxy inverso /api/ hacia backend:8080
│   ├── proxy.conf.json          # Proxy de desarrollo local /api -> localhost:8080
│   └── package.json
├── data/                        # Colección Postman, entorno local y guía de pruebas
├── docker-compose.yml           # Orquestación completa (MySQL 8.4 + Backend + Frontend)
└── README.md
```

---

## Documentación de la API (Swagger UI)

Documentación interactiva OpenAPI 3 disponible en `http://localhost:8080/swagger-ui.html`.

| Método | Endpoint | Roles Permitidos | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Público | Autentica usuario y retorna token JWT. |
| `POST` | `/api/auth/registro` | Público | Registro de cuentas de estudiante. |
| `PATCH` | `/api/auth/password` | Autenticado | Cambio de contraseña propia. |
| `GET/PUT` | `/api/preferencias/me` | Autenticado | Favoritos, método de pago, crema favorita, tema y onboarding. |
| `GET` | `/api/productos` | Público | Listado del catálogo con filtros de categoría y disponibilidad. |
| `PATCH` | `/api/productos/{id}/disponibilidad` | `CAFETERIA`, `COCINA` | Marca un plato como agotado o disponible (con auditoría y SSE). |
| `POST/PUT/DELETE` | `/api/productos/**` | `CAFETERIA` | Gestión completa de productos, precios y reabastecimiento crítico. |
| `GET` | `/api/productos/{id}/kardex` | `CAFETERIA` | Kardex paginado de movimientos del producto. |
| `POST` | `/api/pagos/autorizar` | Autenticado | Emite referencia de pago UTP Pay firmada con HMAC-SHA256. |
| `GET/POST` | `/api/pedidos` | Autenticado | Lista pedidos según rol y emite nuevas órdenes con validación en servidor. |
| `GET` | `/api/pedidos/historial` | Autenticado | Historial paginado en SQL de órdenes entregadas y canceladas. |
| `PATCH` | `/api/pedidos/{id}/estado` | Autenticado | Transición de estados controlada por rol (SoD). |
| `POST` | `/api/pedidos/validar-entrega` | `CAFETERIA`, `RECEPCIONISTA` | Valida entrega en barra mediante QR o PIN de 4 dígitos. |
| `PATCH` | `/api/pedidos/estado-cocina` | `CAFETERIA`, `COCINA` | Pausa o reanuda la recepción de pedidos en cocina. |
| `GET` | `/api/pedidos/recaudacion` | `CAFETERIA`, `RECEPCIONISTA` | Arqueo de caja por canal, top platos y promedio CSAT. |
| `GET/POST` | `/api/itil/incidencias` | Autenticado | Lista y crea Incidentes (P1-P4) y Solicitudes de Servicio. |
| `PATCH` | `/api/itil/incidencias/{id}` | `CAFETERIA`, `RECEPCIONISTA` | Cambia estado (`EN_INVESTIGACION`, `ESCALADA`, `RESUELTA`) y calcula MTTR/SLA. |
| `GET/POST/PATCH` | `/api/itil/problemas` | Lectura: `CAFETERIA`, `RECEPCIONISTA`; Escritura: `CAFETERIA` | Gestión de Base de Errores Conocidos (KEDB). |
| `GET` | `/api/itil/metricas` | `CAFETERIA` | KPIs SLM reales (SLA preparación, Lead Time, MTTR, disponibilidad, CSAT). |
| `GET` | `/api/itil/auditoria` | `CAFETERIA` | Log de auditoría paginado filtrable por entidad. |
| `GET` | `/api/eventos` | Público | Stream SSE en tiempo real para comandas, cocina, stock e incidencias. |
| `CRUD` | `/api/usuarios/**` | `CAFETERIA` | Gestión de usuarios y asignación de los 4 roles. |

---

## Pruebas Automatizadas y Postman

### Backend (40 pruebas unitarias e integración con H2 en memoria)

```powershell
cd backend
.\mvnw.cmd test
```

Incluye cobertura para autenticación JWT, reglas de negocio de pedidos y stock, validación de extras y combos, firma HMAC de pagos, flujo ITIL 4 (KEDB, prioridad P1-P4, MTTR, SLM, auditoría) y pruebas de Segregación de Funciones entre los 4 roles.

### Frontend (10 pruebas unitarias con Vitest)

```powershell
cd frontend
npm test -- --watch=false
```

### Colección de Postman

En la carpeta `data/` se incluyen:
- `Cafeteria API - Seguridad y CRUD.postman_collection.json`
- `Cafeteria Local.postman_environment.json`
- `GUIA_PRUEBAS_POSTMAN.md`

---

## Resolución de Problemas Frecuentes (FAQ)

<details>
<summary><b>1. Error de conexión a MySQL al iniciar en modo local</b></summary>
<br>
Verifica que el servicio MySQL esté activo en el puerto <code>3306</code>. Si tu usuario <code>root</code> tiene contraseña, defínela antes de arrancar:
<pre><code>$env:MYSQL_PASSWORD = "tu_password"</code></pre>
</details>

<details>
<summary><b>2. Puerto 8080, 4200 o 3306 ocupado</b></summary>
<br>
Si tienes contenedores Docker o procesos locales abiertos, detén Docker con <code>docker compose stop</code> o libera los puertos en PowerShell:
<pre><code>Get-NetTCPConnection -LocalPort 8080, 4200 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }</code></pre>
</details>

<details>
<summary><b>3. ¿Es necesario ejecutar scripts SQL manualmente?</b></summary>
<br>
No. Hibernate (<code>ddl-auto=update</code>) crea y actualiza las tablas automáticamente, y <code>BootstrapData</code> precarga las 4 cuentas iniciales, los 11 productos del catálogo y 2 problemas conocidos en la KEDB.
</details>
