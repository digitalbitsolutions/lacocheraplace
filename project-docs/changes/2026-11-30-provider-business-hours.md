# Horario comercial estructurado de proveedores

## Arquitectura y persistencia

El portal público de proveedores está implementado en `shopify-provider-admin` con Remix. La sesión nativa de Shopify Customer Accounts autoriza al proveedor y `ProviderCustomerAuthorization` en MySQL vincula ese cliente con su solicitud de proveedor. El perfil comercial no se duplica en MySQL: se lee y escribe en el metaobject de Shopify `provider_profile`, mediante `provider-portal.server.ts`.

El anterior campo `opening_hours` se conserva como texto libre, para no perder datos existentes. El nuevo campo `business_hours` se añade al mismo metaobject como tipo Shopify `json`. `ensureProviderProfileDefinition` ya añade definiciones de campo que falten al aprobar perfiles; el guardado del portal además comprueba y crea el campo si el metaobject existente aún no lo contiene.

No se crea una base de datos, una migración ni un archivo por proveedor.

## Contrato JSON v1

El valor contiene `schema_version: 1`, una zona IANA en `timezone` y `weekly_hours` con las claves `monday` a `sunday`. Cada día tiene `status` (`open`, `closed` u `open_24h`) e `intervals`. Un intervalo es `{ "start": "09:00", "end": "13:00", "ends_next_day": false }`.

- Los identificadores de día no dependen del idioma.
- `closed` representa un cierre explícito; la ausencia completa de `business_hours` representa un horario aún no configurado.
- `open_24h` representa atención continua durante el día completo.
- Un tramo nocturno usa `ends_next_day: true`; debe terminar antes de su hora de inicio. Así `22:00–06:00` no es ambiguo.
- La versión permite añadir en el futuro cierres excepcionales, vacaciones y horarios por sucursal sin alterar el horario semanal.

## Validación y compatibilidad

La misma validación se usa en el cliente para dar feedback y en el servidor antes de la escritura. Comprueba los siete días, zona IANA, formato `HH:mm`, duración, duplicados, solapes incluidos los de medianoche y el cierre entre domingo y lunes.

Los perfiles sin `business_hours` siguen funcionando. El formulario presenta una cuadrícula inicialmente cerrada, pero no la persiste hasta que el proveedor la edita. Si existe `opening_hours`, se conserva oculto en el envío y se avisa al proveedor que el valor anterior no se modifica automáticamente.

El owner consulta los perfiles aprobados en `Laco Prov Admin > Proveedores` (ruta embebida `/app/providers`). La vista presenta los datos de contacto, ubicación y el horario semanal convertido a texto legible; no da acceso al panel del proveedor.

## Verificación manual

1. Iniciar sesión como proveedor y abrir `/provider`.
2. Abrir lunes a viernes, añadir `09:00–13:00` y `15:00–19:00`; mantener sábado y domingo cerrados.
3. Guardar y recargar; los perfiles de Perú se inicializan con `America/Lima` y los valores ya almacenados se conservan.
4. Confirmar que se recuperan exactamente los tramos y la zona horaria.
5. Probar `22:00–06:00` marcando que termina al día siguiente y verificar que un tramo el día siguiente entre `05:00–08:00` se rechaza.
6. Probar el botón de copia a lunes–viernes y a toda la semana.
