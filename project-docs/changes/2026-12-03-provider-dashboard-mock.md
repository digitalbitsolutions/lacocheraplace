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

## Cierre de despliegue y QA

- Compilacion local y de produccion: correctas.
- Desplegado en `https://admin.lacocheraplace.com` el 2026-12-03.
- Health check: HTTP 200 despues del reinicio de Passenger.
- Validado por producto: el dashboard fue recibido y aprobado como la
  interfaz predeterminada tras el login de proveedor.

## Siguiente evolucion

Sustituir progresivamente los valores de demostracion por metricas reales,
manteniendo el contrato visual de las tarjetas y paneles.
