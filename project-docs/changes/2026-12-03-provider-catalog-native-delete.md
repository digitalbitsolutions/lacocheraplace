# Eliminación nativa de productos desde el portal de proveedor

## Objetivo

Permitir que el proveedor elimine una oferta propia desde `/provider/products`
después de una confirmación explícita, sin crear un catálogo ni estado paralelo
fuera de Shopify.

## Implementación local

- Cada oferta muestra `Eliminar producto` junto a `Guardar cambios`.
- El botón abre un modal que nombra el producto y advierte que la eliminación
  es permanente.
- Al confirmar, el servidor verifica primero que el producto pertenece al
  `catalog_vendor_name` del proveedor autenticado.
- La eliminación usa la mutación nativa Shopify Admin GraphQL `productDelete`.
  Shopify elimina el producto y sus recursos asociados según su modelo nativo.

## Archivos

- `shopify-provider-admin/app/routes/provider.products.tsx`
- `shopify-provider-admin/app/models/provider-portal.server.ts`

## Verificación local

- `npm.cmd run test:business-hours`: correcto.
- `npm.cmd run build`: correcto.

## Riesgo y rollback

`productDelete` es irreversible. El modal requiere confirmación y la acción
queda limitada al catálogo propio. Antes de publicar, validar el flujo con un
producto borrador de prueba. El rollback de la interfaz es revertir estos dos
archivos; un producto ya eliminado no se recupera mediante rollback de código.
