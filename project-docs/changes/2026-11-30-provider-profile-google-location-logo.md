# Perfil de proveedor: ubicación Google y logo

## Objetivo

El proveedor no puede guardar una dirección escrita libremente. Debe seleccionar
una sugerencia de Google Places dentro de Perú, para que el directorio pueda
ubicarlo de forma fiable.

## Cambio local

- La ruta privada `/provider` carga el selector Places API (New).
- Una selección válida rellena y persiste `address_line_1`, `city`,
  `province_or_region`, `postal_code`, `country`, `google_place_id`,
  `latitude` y `longitude` en el metaobject `provider_profile`.
- El servidor rechaza el guardado si no hay `place_id`, coordenadas, ciudad,
  región o un país distinto de Perú.
- El logo se carga desde el dispositivo a Shopify Files. Se admiten PNG, JPG y
  WebP de hasta 5 MB; la URL resultante queda en `logo_source_url`.

## Requisito de producción

La clave de `GOOGLE_MAPS_BROWSER_API_KEY` debe permitir
`https://admin.lacocheraplace.com/*` y tener habilitadas Maps JavaScript API
y Places API (New). La clave nunca se guarda en el repositorio.

## QA de Ches

1. Iniciar sesión desde el enlace de proveedor.
2. Abrir el perfil, buscar y elegir una dirección de Perú en Google.
3. Confirmar que se muestran dirección, ciudad, región y coordenadas validadas.
4. Subir un logo PNG, JPG o WebP menor de 5 MB y guardar.
5. Recargar la página y verificar que el logo y la dirección permanecen.

## Validación local

`npm.cmd run build` completó correctamente el 2026-11-30.
