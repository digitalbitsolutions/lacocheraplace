# Espacio de trabajo de Productos del proveedor

## Objetivo

Convertir la sección `/provider/products` en la interfaz principal de gestión
del catálogo para proveedores, siguiendo la estructura visual aprobada del
panel de La Cochera Place.

## Implementación

- Cabecera oscura y navegación lateral alineadas con el dashboard del
  proveedor; Productos queda identificado como sección activa.
- La tabla conserva las ofertas reales autorizadas del proveedor: título,
  imagen principal, SKU, estado, precio, tipo y cantidad de medios.
- El acceso Servicios desde el menú de Productos dirige a `/provider/services`.
- El acceso Inventario desde el menú de Productos dirige a `/provider/inventory`.
- Se mantienen los flujos nativos ya existentes: crear producto como borrador,
  editar producto Shopify y eliminarlo con confirmación.
- Se añadieron tarjetas de estado del catálogo, resumen, canales de venta,
  alertas y actividad reciente para completar la maqueta de producto.
- Los valores sin una fuente de datos actual (stock, categorías, valoración de
  inventario, actividad e indicadores de canales) están declarados como datos
  de demostración y se reemplazarán por controladores posteriores.

## Verificación

- `npm.cmd run build`: correcto.
- Permanece el aviso preexistente de minificación CSS sobre
  `@media (--p-breakpoints-md-up) and print`; no bloquea la compilación.
