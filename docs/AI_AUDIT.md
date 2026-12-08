# Registro de uso de inteligencia artificial

**Proyecto:** ERP Gastronómico — Backend Fase 2  
**Fecha de revisión:** 8 de diciembre de 2026  
**Alcance:** apoyo en diseño, pruebas y revisión técnica del backend Express con PostgreSQL.

En este registro se muestran las consultas hechas a la IA, las sugerencias que dio y cómo se decidió aplicarlas en el backend. Las sugerencias se revisaron contra el código y las pruebas; la IA sirve de apoyo, no reemplaza la revisión del equipo ni certifica que el sistema sea seguro.

## 1. Diseño de casos de prueba

**Lo que le pregunté a la IA**

> Estoy trabajando en la API del ERP gastronómico con Express, JWT y PostgreSQL. ¿Me ayudas a pensar pruebas para revisar datos mal enviados, rutas sin token, permisos por rol y casos límite? Separa las que puedo probar sin base de datos de las que necesitan PostgreSQL, e indica qué respuesta espero en cada caso.

**Sugerencia de IA**

Validar, al menos, la respuesta de salud, el rechazo de solicitudes protegidas sin token, las restricciones por rol, la validación del registro, las rutas inexistentes y, con una base de datos disponible, las transacciones de creación de comandas y ajuste de stock ante insuficiencia o errores.

**Decisión: aceptada parcialmente**

Se añadieron pruebas automatizadas HTTP para salud, autenticación requerida, rechazo de acceso de un mesero al inventario, respuesta 404 y validación de datos de registro. Están en [`tests/api.test.js`](../tests/api.test.js). No se añadieron pruebas de integración transaccionales: requieren una instancia y datos de PostgreSQL, y la validación local no dependió de una base de datos activa. Esos escenarios quedan identificados como una siguiente etapa de pruebas.

## 2. Robustez y manejo de errores

**Lo que le pregunté a la IA**

> Revisa cómo se manejan los errores y las operaciones asíncronas en este backend. ¿Ves algo que pueda causar respuestas inconsistentes o problemas al guardar comandas y actualizar stock? Sugiere cambios puntuales para manejar errores y evitar que queden datos a medias.

**Sugerencia de IA**

Centralizar el tratamiento de excepciones, validar los datos antes de acceder a los modelos, emplear transacciones para cambios relacionados y devolver errores explícitos cuando una actualización no sea válida o no encuentre el registro.

**Decisión: aceptada**

La aplicación incorpora un middleware central de errores y un adaptador para controladores asíncronos en [`middleware/errorHandler.js`](../middleware/errorHandler.js). Las rutas aplican validaciones de entrada con `express-validator`. La creación de una comanda y el ajuste de insumos usan transacciones y revierten los cambios ante errores en [`models/restaurantModel.js`](../models/restaurantModel.js). Los conflictos de stock y las transiciones de estado no permitidas producen respuestas de error explícitas.

## 3. Autenticación, autorización y consultas

**Lo que le pregunté a la IA**

> Ayúdame a revisar la seguridad de este backend: JWT (firma y expiración), permisos de admin, mesero, cocinero y cajero, y consultas a PostgreSQL. Busca riesgos como permitir accesos con un rol equivocado, que alguien se registre como admin o una posible inyección SQL, y dime qué conviene corregir sin cambiar el stack.

**Sugerencia de IA**

Restringir los algoritmos JWT aceptados y verificar la expiración; denegar el acceso cuando falte un token o los permisos no correspondan; limitar las consultas dinámicas a tablas y campos conocidos, parametrizar los valores y evitar que el registro público permita asignar roles privilegiados.

**Decisión: aceptada**

- [`middleware/auth.js`](../middleware/auth.js) verifica tokens con `HS256` explícito, rechaza tokens inválidos o expirados y responde con 401 o 403 según corresponda.
- [`controllers/authController.js`](../controllers/authController.js) registra usuarios nuevos sin aceptar el rol desde el cuerpo de la solicitud; el rol inicial se asigna como `mesero`. La promoción y administración de roles están restringidas a un administrador.
- [`routes/restaurantRoutes.js`](../routes/restaurantRoutes.js) aplica autenticación y permisos por recurso y operación. Por ejemplo, limita la consulta de inventario y proveedores según el rol.
- [`models/restaurantModel.js`](../models/restaurantModel.js) limita identificadores dinámicos de tablas a un mapa interno de recursos permitidos y usa parámetros para valores de consulta. Los campos modificables también se seleccionan desde listas permitidas.
- Las contraseñas se almacenan mediante bcrypt; los tokens se firman con el secreto de entorno y tienen expiración configurable, con valor predeterminado de ocho horas.

**Alternativa rechazada**

Se descarta permitir que una persona establezca `admin`, `cocinero` o `cajero` durante el registro público. El rol enviado por el cliente no se considera confiable; aceptar esa alternativa habilitaría una elevación de privilegios. El alta pública asigna `mesero`, y el primer administrador se configura manualmente según las instrucciones del [`README.md`](../README.md).

## Alcance y limitaciones

Las pruebas automatizadas actuales verifican las respuestas HTTP y algunos controles de acceso, pero no cubren la lógica contra una base PostgreSQL real, la concurrencia de comandas, expiración temporal de JWT ni una auditoría de seguridad exhaustiva. Antes de desplegar, se deben configurar secretos propios, ejecutar [`queries/schema.sql`](../queries/schema.sql), probar las operaciones con una base de datos de prueba y realizar una revisión adicional acorde al entorno de producción.

No se incluyeron valores ni contenidos del archivo `.env` en este registro.
