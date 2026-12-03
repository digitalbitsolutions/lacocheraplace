# Dashboard inicial de proveedor

## Objetivo

Hacer que `/provider` sea el dashboard por defecto tras el login de proveedor.
La interfaz usa datos de demostracion mientras no existen metricas operativas.

## Implementacion local

- Navegacion lateral y resumen de proveedor.
- Metricas mock de ventas, pedidos, reservas, catalogo, conversion y saldo.
- Tarjetas de tendencia, categorias, pedidos, reservas, inventario y
  liquidaciones; todos los valores estan identificados como demostracion.
- Accesos a catalogo (`/provider/products`) y configuracion de perfil
  (`/provider?view=profile`).
- El formulario de perfil existente se conserva en la vista de configuracion.

## Verificacion

- npm.cmd run build: correcto.
- Pendiente QA visual de escritorio y movil antes de desplegar.
