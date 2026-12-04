# Panel de Marketing del proveedor

## Implementación

- Nueva ruta protegida `/provider/marketing` construida sobre
  `ProviderWorkspace` y sus primitivas reutilizables.
- Incluye indicadores de atribución, rendimiento en el tiempo, distribución de
  canales, campañas y accesos a herramientas de marketing.
- Las campañas toman nombre e imagen de ofertas activas reales cuando están
  disponibles.

## Datos de demostración

No hay todavía entidades de campaña, atribución, visitas ni conversiones. Los
valores de ventas, resultados, períodos, canales y herramientas son una
maqueta que se conectará a sus futuros controladores.

## Verificación

- `npm.cmd run build`: correcto.
- El aviso CSS de minificación existente no bloquea el build.
