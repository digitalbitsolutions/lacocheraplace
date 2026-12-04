# Espacio de trabajo de Servicios del proveedor

## Objetivo

Incorporar una sección dedicada a servicios en el portal de proveedor, con la
estructura visual aprobada para gestionar este tipo de oferta.

## Implementación

- Nueva ruta protegida: `/provider/services`.
- Normalizada sobre `ProviderWorkspace`: navegación global y estilos compartidos
  con Productos, Inventario, Analíticas y Marketing.
- Lista únicamente las ofertas reales del proveedor cuyo tipo es `service`.
- La tabla muestra información disponible actualmente: imagen, título, SKU,
  estado y precio desde Shopify.
- El botón Añadir servicio crea una oferta de tipo servicio como borrador
  mediante la mutación nativa existente.
- Las categorías, disponibilidad, indicadores y controles de importación,
  exportación, filtros y ordenación son datos de maqueta hasta que existan los
  controladores correspondientes.

## Verificación

- `npm.cmd run build`: correcto.
- Se conserva el aviso CSS preexistente de la compilación, sin impacto en el
  resultado generado.
