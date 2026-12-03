# Catálogo de proveedor: tipo y medios nativos

## Hito completado

El portal `/provider/products` permite que cada proveedor cree y edite ofertas
propias en Shopify como borradores.

- El proveedor selecciona `Producto` o `Servicio`; se guarda en el metafield de
  producto `lcp.offer_type`.
- Puede adjuntar hasta cinco archivos por envío: imágenes o vídeo.
- Los medios se cargan mediante staged uploads y `productCreateMedia` de
  Shopify; no se usan almacenamiento ni URLs externas.
- La galería del portal muestra miniaturas de imágenes, previsualización o
  indicador para vídeo, tipo de medio y estado de procesamiento Shopify.
- La autorización del servidor mantiene la restricción por
  `catalog_vendor_name`; un proveedor no puede editar ni adjuntar medios a
  productos ajenos.

## QA de producción

Se validó un vídeo adjunto a un borrador de prueba: Shopify lo devolvió como
`VIDEO`, estado `READY`, con miniatura disponible. Se eliminó un duplicado del
borrador tras crear un respaldo privado y se conservó una única oferta de
prueba con su vídeo.

## Próximo paso

Definir la disponibilidad y reservas de las ofertas de tipo `Servicio` a partir
de `provider_profile.business_hours`; no se habilitan reservas automáticas hasta
aprobar duración, capacidad, intervalo y antelación.
