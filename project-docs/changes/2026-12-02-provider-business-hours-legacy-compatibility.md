# Horario de proveedor visible en panel owner

## Incidencia

Los perfiles creados con el formulario anterior guardaban el horario como JSON
en `opening_hours` (`days` y `periods`). El panel owner solo leía el contrato
nuevo `business_hours` (`weekly_hours`), por lo que mostraba que no había
horario estructurado aunque el proveedor sí hubiera registrado uno.

## Corrección local

- Se incorpora un conversor estricto desde el JSON histórico al contrato
  `business_hours` v1.
- `/app/providers` muestra el horario convertido cuando `business_hours` está
  vacío y deja claro que procede de un valor heredado.
- Al abrir el perfil del proveedor, el portal rellena el valor estructurado
  convertido; al siguiente guardado se persiste en el campo Shopify JSON
  `business_hours`, sin borrar `opening_hours`.
- Los JSON inválidos siguen sin mostrarse como horarios válidos.

## Verificación local

- `npm.cmd run test:business-hours`: correcto, incluida conversión de horario
  partido heredado.
- `npm.cmd run build`: correcto. Se mantiene el aviso CSS preexistente de
  `@media (--p-breakpoints-md-up) and print`.

## Despliegue

- Desplegado el `2026-12-02` en `https://admin.lacocheraplace.com`.
- Se creó un respaldo del release anterior en el host antes de extraer el
  paquete.
- `npm ci`, `npm run build`, `npm run setup` y el reinicio de Passenger
  finalizaron correctamente; Prisma no tenía migraciones pendientes.
- `/healthz` responde HTTP `200` y las rutas privadas de proveedor responden
  con `no-store` y sin caché compartida.

## Cierre de QA en producción

- El proveedor de prueba `christian.rojas@students.salle.url.edu` guardó un
  horario desde `/provider` y lo recuperó correctamente tras recargar.
- Shopify conserva `business_hours` como JSON válido v1: zona
  `America/Lima`, lunes abierto de `09:00` a `18:00` y los demás días cerrados.
- `Laco Prov Admin > Proveedores` (`/app/providers`) muestra el mismo horario
  de forma legible para el owner.
- Se identificó un perfil duplicado archivado para el mismo correo. Se creó un
  respaldo privado en el host y se eliminó únicamente ese perfil; queda un
  único perfil aprobado para el correo de prueba.
- Se endureció el alta, la aprobación y la creación desde el portal para
  rechazar un correo que ya tenga cualquier `provider_profile`, incluso si está
  archivado.
- El envío del horario se reforzó: el servidor reconstruye el JSON a partir de
  los controles nativos de día y hora si el campo oculto no llega en el envío.
