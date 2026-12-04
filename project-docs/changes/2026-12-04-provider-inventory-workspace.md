# Espacio de trabajo de Inventario del proveedor

## Objetivo

Crear la sección `/provider/inventory` con el panel de control de inventario
aprobado para proveedores de La Cochera Place.

## Ingeniería y reutilización

- Se creó `app/components/provider-workspace.tsx` con el marco compartido del
  portal: cabecera, navegación lateral, tarjeta de métrica, panel y píldora de
  estado.
- Inventario consume esas primitivas en lugar de duplicar el layout y los
  estados visuales. Las próximas secciones pueden adoptar el mismo componente.

## Datos

- Los productos, imágenes, títulos, SKU y precios proceden del catálogo real
  del proveedor y se limitan a ofertas de tipo producto.
- Stock disponible, reservado, entrante, ubicaciones, valor, movimientos y
  reposición son datos de maqueta deterministas hasta implementar el modelo y
  controladores de inventario.

## Verificación

- `npm.cmd run build`: correcto.
- El aviso CSS preexistente no impide generar los bundles de producción.
