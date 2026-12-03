# Corrección OAuth al guardar perfil de proveedor

## Incidencia

Al guardar el perfil desde `/provider`, el portal mostraba un fallo al solicitar
un token en `https://lacocheraplace.myshopify.com/admin/oauth/access_token`.
El horario validado en el cliente no llegaba a persistirse.

## Corrección

- `shopify-provider-admin/app/models/provider-portal.server.ts` solicita el
  token de client credentials con `application/x-www-form-urlencoded`, el
  formato requerido por Shopify.
- El fallback reconoce tanto `SHOPIFY_CLIENT_SECRET` como
  `SHOPIFY_API_SECRET`.
- Los errores OAuth incluyen el estado HTTP cuando Shopify no devuelve un
  payload de error utilizable, sin incluir secretos ni tokens.

## Verificación y despliegue

- Local: `npm.cmd run test:business-hours` y `npm.cmd run build` correctos.
- Producción: se guardó la versión anterior de
  `provider-portal.server.ts` en
  `/home/lacocheraplace/.laco-provider-admin/backups/provider-portal.server.ts-20261203T205651Z.bak`.
- Producción: `npm ci`, `npm run build` y reinicio de Passenger correctos.
- OAuth desde el host: HTTP `200` con token recibido.
- `https://admin.lacocheraplace.com/healthz`: HTTP `200`.

## Riesgo y siguiente paso

El flujo real de guardado requiere una sesión de proveedor, por lo que queda
una prueba manual: modificar el horario en `/provider`, guardar y confirmar
el aviso de éxito tras la recarga.
