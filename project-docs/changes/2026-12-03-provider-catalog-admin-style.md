# Panel de catálogo de proveedor inspirado en Shopify Admin

## Objetivo

Dar al proveedor una experiencia de catálogo semejante a la lista de productos
de Shopify Admin, sin concederle acceso a Shopify Admin ni a productos ajenos.

## Implementación local

- Cabecera de Productos con resumen de ofertas totales, activas y borradores.
- Vistas de catálogo: Todos, Activos, Borradores y Archivados.
- Búsqueda por título y tabla de ofertas con imagen, estado, precio, tipo y
  cantidad de medios.
- Alta y edición en paneles separados; las mutaciones siguen creando y
  actualizando productos nativos de Shopify.
- Menú Más acciones por fila con edición y eliminación confirmada.
- La autorización del servidor sigue siendo por `catalog_vendor_name`.

## Verificación

- `npm.cmd run build`: correcto.
- Pendiente de QA visual y funcional con una sesión de proveedor antes de
  desplegar.
