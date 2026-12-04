# Panel de Analíticas del proveedor

## Implementación

- Nueva ruta protegida `/provider/analytics`, construida sobre los componentes
  reutilizables de `provider-workspace.tsx`.
- Incluye métricas de GMV, pedidos, unidades/reservas y conversión; gráfico de
  ventas, distribución por categoría, ranking y origen de ventas.
- El ranking aprovecha las ofertas activas reales y sus imágenes del catálogo
  del proveedor.

## Datos de demostración

No existe aún un modelo de pedidos, reservas, atribución ni agregados de
analítica para el portal. GMV, conversiones, series temporales, categorías y
origen de ventas se muestran con valores ficticios para validar la interfaz y
se sustituirán al conectar los controladores correspondientes.

## Verificación

- `npm.cmd run build`: correcto.
- El aviso CSS de minificación ya existente no bloquea la generación.
