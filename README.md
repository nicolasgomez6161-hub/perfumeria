# Aroma · Perfumería

Aplicación web **pensada desde el móvil** para gestionar una perfumería pequeña. Resuelve el problema concreto de registrar el catálogo de fragancias, la agenda de clientes y las ventas con control de stock, sin planillas ni sistemas pesados.

**Público objetivo:** dueños y empleados de perfumerías boutique o vendedores que atienden desde el celular.

## Stack

- **Backend:** Node.js + Express + MySQL (`mysql2`).
- **Frontend:** HTML, CSS y JavaScript vanilla (SPA con router por hash). Sin frameworks ni etapas de build.
- **Base de datos:** MySQL/MariaDB de XAMPP.

## Puesta en marcha

1. Iniciar **MySQL desde XAMPP** (panel de control → Start en MySQL).
2. En la carpeta del proyecto:

```bash
npm install
npm run init-db     # crea la BD, las 5 tablas y los datos de ejemplo
npm start
```

3. Abrir en el celular o en el navegador: **http://localhost:3000**  
   Para probarlo desde el teléfono, usar la IP de la PC en la red: `http://<IP_DE_LA_PC>:3000`.

Si tu MySQL tiene otra contraseña o usuario, copiar `.env.example` a `.env` y editar los valores.

## Modelo de datos

5 tablas relacionadas (InnoDB, claves foráneas):

```
categorias ──< productos ──< detalle_ventas >── ventas >── clientes
```

| Tabla | Función | Relación |
|---|---|---|
| `categorias` | Orientales, Florales, Cítricas, etc. | 1:N con `productos` |
| `productos` | Perfumes: nombre, marca, precio, stock, foto, activo | N:1 con categorías, 1:N con detalle |
| `clientes` | Nombre, apellido, teléfono, correo, dirección | 1:N con `ventas` |
| `ventas` | Comprobante: cliente, fecha, total, observaciones | N:1 con clientes, 1:N con detalle |
| `detalle_ventas` | Items de cada venta: cantidad, precio unitario, subtotal | N:1 con ventas y productos |

El script completo está en `sql/schema.sql`.

## Funcionalidades

**CRUD completo (alta, listado, edición y baja):**

- **Perfumes:** crear, editar, filtrar por categoría, buscar, dar de baja (soft delete) y reactivar.
- **Clientes:** crear, editar, buscar y eliminar (se bloquea si tiene ventas asociadas).
- **Ventas:** crear desde un selector de perfumes con cantidades, editar, ver detalle y eliminar.

**Reglas de negocio:**

- Cada venta descuenta el stock de los productos.
- Editar una venta restaura el stock anterior y aplica el nuevo detalle.
- Eliminar una venta devuelve las unidades al stock.
- Todo se hace dentro de transacciones con bloqueo de filas (`FOR UPDATE`) para evitar ventas por encima del stock.
- Alertas de stock bajo (≤ 8 unidades) en el inicio.

**Experiencia de usuario mobile:**

- Navegación inferior fija con 4 destinos: Inicio, Perfumes, Clientes, Ventas.
- Botón flotante `+` para crear registros; botones táctiles grandes (mín. 40–52 px).
- Formularios en *bottom sheet*, campos de 16 px (evita zoom automático en iOS), `inputmode` y teclados adecuados para teléfono y fecha.
- Diseño centrado con ancho máximo de 480 px: no hay versión de escritorio.
- Fotos de perfumes desde Unsplash con ilustración local de respaldo si no hay conexión o no se carga la URL.

## API REST

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/resumen` | Métricas, stock bajo y últimas ventas |
| GET | `/api/categorias` | Listado de categorías |
| GET/POST | `/api/productos` | Listar / crear perfume |
| GET/PUT/DELETE | `/api/productos/:id` | Detalle / editar / dar de baja |
| PATCH | `/api/productos/:id/estado` | Activar o desactivar |
| GET/POST | `/api/clientes` | Listar / crear cliente |
| GET/PUT/DELETE | `/api/clientes/:id` | Detalle / editar / eliminar |
| GET/POST | `/api/ventas` | Listar / crear venta |
| GET/PUT/DELETE | `/api/ventas/:id` | Detalle / editar / eliminar |

Todas las respuestas usan `{ ok: true, data: ... }` o `{ ok: false, message, errors }`.

## Estructura

```
sql/schema.sql            Base de datos y datos de ejemplo
scripts/init-db.js        Inicializador de la BD
src/config.js             Configuración (variables de entorno)
src/db.js                 Pool de conexiones
src/helpers.js            Validaciones y errores HTTP
src/routes/               Rutas de categorías, productos, clientes y ventas
src/app.js                App Express, estáticos y manejo de errores
public/index.html         Shell de la SPA
public/styles.css         Diseño mobile-first
public/app.js             Router, vistas y formularios
server.js                 Punto de entrada
```
