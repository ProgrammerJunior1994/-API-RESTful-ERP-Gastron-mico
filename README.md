# ERP Gastronómico API

API REST con Express y PostgreSQL para autenticación, comandas, menú, inventario e insumos.

El registro de prompts formalizados, sugerencias de IA y decisiones técnicas está en [docs/AI_AUDIT.md](./docs/AI_AUDIT.md).

## Inicio

1. Instala Node.js y PostgreSQL.
2. Copia `.env.example` a `.env` y configura la conexión, un `JWT_SECRET` aleatorio y `CORS_ORIGIN`.
3. Crea la base de datos configurada y ejecuta `queries/schema.sql` en ella.
4. Ejecuta `npm install` y `npm run dev` (o `npm start`).

La API escucha en `http://localhost:3000`. `GET /api/health` comprueba que el servidor esté activo.
El registro público crea cuentas con rol `mesero`. Para crear el primer administrador, registra una cuenta y promociónala desde PostgreSQL:

```sql
UPDATE users SET role = 'admin' WHERE username = 'tu_usuario';
```

Inicia sesión con `POST /api/auth/login` y envía el token como `Authorization: Bearer <token>`.
El administrador puede asignar los roles `admin`, `mesero`, `cocinero` y `cajero` mediante `PATCH /api/auth/users/:id/role`.

## Rutas principales

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/api/auth/register` | Público; siempre registra como mesero |
| POST | `/api/auth/login` | Público |
| GET | `/api/auth/users` | Admin |
| PATCH | `/api/auth/users/:id/role` | Admin |
| GET, POST | `/api/orders` | Autenticado; crear solo admin/mesero |
| GET | `/api/orders/:id` | Autenticado; mesero solo consulta las propias |
| PATCH | `/api/orders/:id/status` | Admin, cocinero o cajero según transición |
| GET | `/api/menu-items` | Autenticado |
| CRUD | `/api/menu-items` | Admin |
| GET | `/api/ingredients` | Autenticado |
| CRUD | `/api/ingredients` | Admin |
| POST | `/api/ingredients/:id/adjust-stock` | Admin o cocinero |
| CRUD | `/api/suppliers` | Admin |

Las comandas aceptan `table_number` e `items: [{ "menu_item_id": 1, "quantity": 2 }]`.
La creación descuenta stock de platillos dentro de una transacción. Los estados permitidos son
`pendiente` → `en_preparacion` → `entregado` → `pagado`. El listado acepta filtros
`table_number`, `waiter_id` (admin) y `status`; los meseros solo ven sus propias comandas.

Las rutas heredadas `/api/clients` y `/api/roles` siguen disponibles para administradores.
