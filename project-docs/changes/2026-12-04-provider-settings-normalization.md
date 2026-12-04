# Normalización de Configuración del proveedor

## Estado al cierre

El portal de proveedor cuenta con navegación y estilo compartidos mediante
`ProviderWorkspace` para Productos, Servicios, Inventario, Analíticas,
Marketing y Configuración.

Se retiraron del menú visible de proveedor los accesos a Pedidos y Marketing,
sin eliminar datos ni lógica asociada.

## Configuración

La pantalla principal está en `/provider/settings` y usa enlaces de ruta para
las subsecciones ya implementadas:

- `/provider/settings/hours`: gestión funcional de horario semanal,
  tramos, copia de horarios, 24 horas y validación. Persiste
  `businessHours` en el perfil existente.
- `/provider/settings/location`: dirección y coordenadas reales del perfil,
  con controles de cobertura preparados para persistencia posterior.
- `/provider/settings/shipping`: métodos de entrega, recogida, entrega local,
  costes y vista previa. Sus reglas comerciales son actualmente maqueta.

Los datos comerciales principales —nombre, descripción, contacto, web y datos
legales— continúan guardándose mediante el controlador existente del perfil de
proveedor.

## Próximo paso

Persistir el modelo de cobertura y las reglas de envío/recogida; después
conectar esos datos a la ficha pública y al flujo de compra/reserva.
