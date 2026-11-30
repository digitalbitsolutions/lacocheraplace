# Provider Registration Workflow

## Objetivo
Implementar un alta de proveedores separada del registro de clientes, con revision manual, geocodificacion Google y perfil enriquecido en Shopify Metaobjects.

## Estado actual
- Estado de QA actual (2026-11-02): el alta pública está desplegada y queda pendiente de la prueba funcional de Ches. No se deben introducir nuevos cambios hasta recibir el resultado de esa prueba.
- El formulario publico de alta vive en [provider-application-form.liquid](/d:/development/lacocheraplace.com/theme-dawn-export/sections/provider-application-form.liquid)
- La pagina publica prevista usa [page.quiero-ser-proveedor.json](/d:/development/lacocheraplace.com/theme-dawn-export/templates/page.quiero-ser-proveedor.json)
- La solicitud se sigue serializando en `contact[body]` con un bloque legible para email admin
- Ademas, el formulario ya crea un registro estructurado `provider_application_request` mediante app proxy
- El formulario puede capturar `google_place_id`, `latitude` y `longitude` cuando el usuario selecciona una sugerencia de Google Maps
- La browser key publica para autocomplete ya no se guarda en el theme; la app proxy la entrega desde `GOOGLE_MAPS_BROWSER_API_KEY` cuando esta configurada
- El autocompletado usa Places API (New) y solo solicita sugerencias de direcciones de Perú (`includedRegionCodes: ['pe']`, región `PE`). Antes de guardar una selección, valida que su país sea `PE`; el selector de país y la validación del app proxy también aceptan únicamente Perú. No se debe restaurar el widget clásico `google.maps.places.Autocomplete`, porque requiere la API heredada y no es compatible con la configuración actual.
- La ubicación se captura en este orden: departamento de Perú, ciudad perteneciente a ese departamento y dirección del negocio. La ciudad es un `select` dependiente del departamento, con el listado local de ciudades peruanas; la dirección conserva las sugerencias de Places API (New).
- El horario se guarda en `opening_hours` como JSON versionado con zona horaria `America/Lima`, siete días y una o dos franjas `{ opens, closes }` por día habilitado. En cada día activo el proveedor elige horario continuo (una franja) u horario partido (dos franjas ordenadas y sin solaparse). Esta estructura sustituye el texto libre para las nuevas solicitudes; los registros históricos en texto se mantienen legibles.
- El envío valida en cliente y servidor. El botón se mantiene pulsable para que el proveedor vea los errores de los campos incompletos o inválidos. Los errores estructurados devueltos por el app proxy se muestran junto al campo correspondiente. Si el proxy falla por un error técnico (por ejemplo, una subida de archivos), el formulario se entrega igualmente mediante el contacto nativo de Shopify y el correo indica que el registro estructurado requiere revisión técnica.
- WhatsApp, logo y consentimiento son obligatorios. La galería admite hasta seis imágenes. Los adjuntos se suben a Shopify Files y se persisten sus URLs en la solicitud.
- La consola del owner ya existe como custom app embebida en Shopify Admin: `Laco Prov Admin`
- El acceso operativo validado a esa consola es: `https://admin.shopify.com/store/lacocheraplace/apps` -> `Laco Prov Admin` -> `Abrir app`
- Si Shopify muestra la pantalla de revision/permisos de app no publicada, el owner debe pulsar `Actualizar`
- La pantalla final esperada es la vista embebida `Solicitudes de proveedores`, no la URL publica del tunnel abierta directamente
- La definicion objetivo del perfil esta descrita en [provider_profile_metaobject_definition.json](/d:/development/lacocheraplace.com/sample-data/provider_profile_metaobject_definition.json)
- El helper manual de aprobacion sigue disponible en [provider_approval_workflow.py](/d:/development/lacocheraplace.com/scripts/provider_approval_workflow.py) como soporte o migracion

## Decisión de arquitectura de autenticación (2026-11-17)

### Decisión

La arquitectura objetivo para los proveedores será **Shopify Customer Accounts**
como identidad y sesión nativas. El portal actual basado en invitación por correo y
cookie propia es transitorio y no debe evolucionar como sistema de login definitivo.

Shopify no ofrece un rol nativo de cuenta de cliente llamado `Proveedor`. Los roles
de Shopify Admin están destinados a personal interno o colaboradores y no se deben
usar para dar acceso a proveedores externos. Los roles B2B (`ordering only` y
`location admin`) representan compradores de una empresa, no proveedores del
marketplace.

El rol se resolverá como una autorización de negocio de La Cochera Place, asociada
a una cuenta de cliente nativa de Shopify:

```text
Customer Account de Shopify
  -> Customer ID único
  -> autorización lógica provider
  -> provider_profile y catálogo del proveedor
```

### Contrato objetivo

- Cada proveedor aprobado tiene una sola cuenta de cliente Shopify, identificada
  por su `Customer ID` y correo normalizado.
- La autorización `provider` se guardará explícitamente en el modelo de proveedor
  (metafield o relación estructurada con `provider_profile`); no se inferirá por
  nombre, email ni `product.vendor`.
- El portal solo permitirá operar sobre el `provider_profile` asociado al
  `Customer ID` autenticado y sobre el catálogo cuyo `product.vendor` coincida
  exactamente con el `catalog_vendor_name` de su solicitud aprobada. Ese
  vínculo se resuelve en el servidor; el proveedor nunca puede elegir ni
  modificar el propietario del catálogo.
- La autenticación, cierre de sesión, verificación por correo, recuperación y
  persistencia de sesión serán responsabilidad de Shopify Customer Accounts.
- El proveedor no recibirá acceso a Shopify Admin, a usuarios internos ni a datos
  de otros proveedores.

### Flujo objetivo

1. El aspirante presenta su solicitud pública.
2. La solicitud queda en `pending` y se revisa en `Laco Prov Admin`.
3. Al aprobarla, la app localiza o crea el Customer Account de Shopify usando el
   correo normalizado y lo vincula con el `provider_profile`.
4. El proveedor entra con el login nativo de Customer Accounts de Shopify
   (correo y código de un solo uso, sin contraseña gestionada por la app).
5. El portal obtiene la identidad autenticada y valida la autorización `provider`
   antes de cargar o actualizar su perfil.
6. Si el usuario no tiene autorización, se bloquea el portal aunque posea una
   cuenta de cliente válida.

### Migración planificada

1. Activar y configurar Customer Accounts en Shopify, sin usar cuentas legacy.
2. Ampliar los permisos de la app solo con los scopes de clientes necesarios y
   aprobados; el acceso a datos de clientes se tratará como datos protegidos.
3. Añadir al modelo de proveedor una relación estable con `Customer ID` y el
   estado de autorización `provider`.
4. Implementar el callback/OAuth de Customer Account API para el portal y exigir
   esa sesión en lugar de `laco_provider_portal`.
5. Migrar proveedores aprobados: deduplicar por correo y conservar el
   `provider_profile` y catálogo existentes.
6. Retirar `ProviderPortalInvite`, `ProviderPortalSession` y
   `/provider/access/:token` tras una ventana de compatibilidad y una prueba de
   reversión.

### Estado transitorio y reglas operativas

- Hasta completar la migración, el acceso usa una invitación de un solo uso para
  crear una cookie de portal de 30 días. Después se accede por `/provider` desde
  el mismo navegador.
- Si se borra la cookie o se cambia de dispositivo, el sistema actual requiere
  reemitir una invitación; no existe contraseña de proveedor.
- La activación requiere confirmación `POST`, para que los escáneres de correo no
  consuman la invitación con un `GET` automático.
- La app bloquea solicitudes repetidas para un correo normalizado. Esto no crea
  ni modifica usuarios de Shopify Admin.
- El portal puede usar credenciales cliente de la app cuando no exista una sesión
  offline de Shopify en MySQL; es una dependencia técnica transitoria y no
  sustituye Customer Accounts como identidad del proveedor.

### ImplementaciÃ³n de Customer Accounts (2026-11-17)

La app declara el cliente de Customer Account API con callback
`https://admin.lacocheraplace.com/provider/auth/callback`. El login del
proveedor usa OAuth 2.0 con PKCE contra los endpoints descubiertos desde
Shopify; la app nunca recibe ni almacena contraseÃ±as o cÃ³digos del cliente.

Al aprobar una solicitud, cuando `PROVIDER_CUSTOMER_ACCOUNTS_ENABLED=true`, la
app busca o crea un `Customer` por correo normalizado y guarda su GID en
`customer_id` de `provider_application_request`. Solo se concede acceso si ese
GID coincide con una solicitud aprobada; al guardar el perfil, el mismo GID se
propaga a `provider_profile`.

La tienda sigue reportando `customerAccounts = DISABLED`. Antes de habilitar la
variable en producciÃ³n hay que activar **Settings > Customer accounts > Edit >
Customer accounts**, desplegar la configuraciÃ³n de la app, reautorizar
`read_customers` y `write_customers`, y confirmar el callback anterior. Tras
ello Ches puede presentar una solicitud y, al aprobarla, recibirá
`/provider/login`: Shopify enviará su código nativo y la app verificará
`Customer ID -> solicitud aprobada -> provider_profile`.

## Flujo actual
1. El proveedor abre la pagina publica `Quiero ser proveedor`
2. Completa datos del negocio, contacto, direccion, categorias, descripcion y enlaces
3. El formulario genera:
   - `submission_id`
   - `provider_slug`
   - `status = pending`
   - `google_place_id`, `latitude` y `longitude` si se selecciona una sugerencia de Google
4. Shopify recibe la solicitud como contacto extendido para email de respaldo
5. En paralelo, la custom app crea un metaobject `provider_application_request`
6. El owner revisa la solicitud desde `Laco Prov Admin`
7. Si procede, la app aprueba o declina la solicitud
8. Al aprobar, se reutilizan las coordenadas del formulario; si faltan, el helper manual puede seguir geocodificando con Google Maps Geocoding API
9. Con coordenadas validas se crea el metaobject `provider_profile`
10. Despues se vincula o prepara el catalogo del proveedor en Shopify

## Metaobject intermedio de solicitudes
Tipo: `provider_application_request`

Estados operativos:
- `pending`
- `approved`
- `declined`

Campos clave:
- `submission_id`
- `status`
- `provider_slug`
- `display_name`
- `legal_name`
- `catalog_vendor_name`
- `contact_name`
- `email`
- `phone`
- `whatsapp`
- `address_line_1`
- `address_line_2`
- `city`
- `postal_code`
- `province_or_region`
- `country`
- `google_place_id`
- `latitude`
- `longitude`
- `account_holder`
- `tax_id`
- `iban`
- `bank_name`
- `bank_country`
- `service_categories`
- `description`
- `opening_hours`
- `website_url`
- `instagram_url`
- `facebook_url`
- `tiktok_url`
- `youtube_url`
- `logo_source_url`
- `gallery_source_urls`
- `decline_reason`
- `submitted_at`
- `reviewed_at`
- `reviewed_by_email`
- `provider_profile_handle`
- `provider_profile_id`

## Campos capturados en el formulario
- `display_name`
- `legal_name`
- `catalog_vendor_name`
- `contact_name`
- `email`
- `phone`
- `whatsapp`
- `address_line_1`
- `address_line_2`
- `city`
- `postal_code`
- `province_or_region`
- `country`
- `google_place_id`
- `latitude`
- `longitude`
- `service_categories`
- `description`
- `opening_hours`
- `website_url`
- `instagram_url`
- `facebook_url`
- `tiktok_url`
- `youtube_url`
- `logo_source_url`
- `gallery_source_urls`
- `provider_slug`
- `submission_id`
- `status`

## Metaobject objetivo
Tipo: `provider_profile`

Campos previstos:
- `provider_slug`
- `display_name`
- `legal_name`
- `catalog_vendor_name`
- `contact_name`
- `email`
- `phone`
- `whatsapp`
- `address_line_1`
- `address_line_2`
- `city`
- `postal_code`
- `province_or_region`
- `country`
- `latitude`
- `longitude`
- `google_place_id`
- `service_categories`
- `description`
- `opening_hours`
- `logo`
- `gallery`
- `logo_source_url`
- `gallery_source_urls`
- `website_url`
- `instagram_url`
- `facebook_url`
- `tiktok_url`
- `youtube_url`
- `status`
- `source_submission_id`

## Registro de QA: Customer Accounts nativas (2026-11-17)

### Alcance y estado al pausar

La prueba del proveedor externo `christian.rojas@students.salle.url.edu` queda
pausada en la pantalla nativa de Shopify Customer Accounts que solicita el
código de verificación enviado por correo. No se han realizado más cambios de
datos ni del flujo después de alcanzar esta pantalla.

### Flujo validado

1. Se reinició la prueba eliminando únicamente el Customer de prueba sin
   pedidos y las solicitudes de proveedor de ese correo. No se modificaron
   clientes reales, productos, perfiles existentes ni el usuario administrador.
2. Ches presentó una nueva solicitud desde
   `https://www.lacocheraplace.com/pages/quiero-ser-proveedor`.
3. El owner la aprobó desde `Laco Prov Admin`.
4. La app creó o reutilizó el Customer nativo de Shopify y persiste la
   autorización en MySQL, tabla `ProviderCustomerAuthorization`, vinculando
   `customerId`, `applicationHandle` y correo. Esta tabla se usa porque las
   definiciones de metaobjects ya alcanzaron el máximo de 40 campos y no se
   debe añadir un campo `customer_id` a ellas.
5. La app envió el correo de aprobación con el enlace de acceso a
   `/provider/login`.
6. Shopify presentó a Ches su pantalla de login nativa y anunció el envío del
   código de un solo uso al correo autorizado.

### Incidencia de caché y corrección desplegada

La URL simple `/provider/login` tenía una respuesta antigua cacheada que
redirigía a `/provider/access-required`. Se verificó que añadir un parámetro
nuevo a la URL iniciaba correctamente el OAuth de Customer Accounts.

La corrección está desplegada en producción:

- `/provider/login` y `/provider/auth/callback` responden con
  `Cache-Control: no-store, private, max-age=0` y `Pragma: no-cache`.
- Cada correo de aprobación genera una URL de login única con
  `flow=native-customer-account` y un valor aleatorio. Ese valor no es un
  secreto ni concede acceso: solo evita reutilizar una redirección cacheada.
- Se verificó en producción una respuesta `302` hacia Shopify con
  `X-Cache: MISS`, cookie PKCE y las cabeceras `no-store`.

### Propietario del código de acceso

El código de seis dígitos lo genera y lo entrega Shopify Customer Accounts al
correo del cliente. La app no recibe, almacena ni envía ese código; solo inicia
el OAuth y, tras el callback, valida la autorización de proveedor. Shopify
utiliza la dirección remitente configurada en el administrador de la tienda.

### Próximo paso de QA

Ches debe recibir e introducir el código. El callback debe validar la cadena
`Customer ID -> ProviderCustomerAuthorization -> solicitud aprobada` y llevarlo
a `/provider`, donde verá el formulario para completar su perfil de proveedor
y el acceso a `Mis productos`.

### Catálogo del proveedor (desplegado, pendiente de QA funcional)

- La ruta autenticada `/provider/products` lista únicamente los productos cuyo
  `vendor` es el nombre de catálogo registrado en la solicitud aprobada.
- El proveedor puede crear productos en estado `DRAFT` y editar título,
  descripción, estado y el precio de la variante principal de sus productos.
- Cada lectura y mutación comprueba en el servidor la propiedad exacta del
  producto. No se acepta un `vendor` proporcionado por el navegador.
- Los productos con varias variantes conservan sus variantes adicionales: la
  primera versión del portal solo edita su variante principal. La gestión
  completa de variantes e imágenes queda fuera de este lote.

## Registro de QA: login y perfil del proveedor (2026-11-24)

### Resultado validado en producción

- Se publicó la configuración de la app `laco-prov-admin-25` con el scope de
  Customer Account API `customer_read_customers` y el owner reautorizó la app.
- La autenticación nativa de Shopify Customer Accounts completó correctamente:
  código de un solo uso, callback OAuth, consulta de `Customer ID` y
  autorización del proveedor.
- El proveedor autenticado pudo abrir `/provider`, completar su perfil y recibió
  el mensaje `Perfil guardado correctamente.`
- Los datos quedaron guardados sin modificar otros perfiles ni cuentas Shopify.

### Comportamiento actual tras guardar

Guardar el formulario permanece en `/provider` y muestra una confirmación en la
misma página. No existe aún una redirección automática ni un destino adicional
tras el guardado; por tanto este comportamiento no es un error de autenticación.

El módulo `Mis productos` se desplegó en producción el `2026-11-24`. El perfil
del proveedor muestra el enlace a `/provider/products`; esa ruta exige la misma
sesión autenticada y sin sesión redirige a `/provider/access-required`. Falta
la QA funcional con un proveedor autenticado: listado, creación en borrador y
edición de un producto propio.

Para abrir el catálogo desde una sesión nueva se usa
`/provider/login?return_to=/provider/products`. El destino se guarda dentro de
la transacción OAuth y solo acepta la ruta interna del catálogo, de modo que el
callback no puede utilizarse como redirección abierta. Las páginas privadas se
sirven con `Cache-Control: no-store` para evitar mostrar un perfil desactualizado
desde caché del navegador.

### Diagnóstico temporal

`PROVIDER_AUTH_DIAG=1` sigue activo de forma temporal en producción para
confirmar el cierre de este QA. Debe desactivarse después de validar el siguiente
despliegue o cuando ya no haga falta investigar el login.

## Gestion desde Shopify Admin
### App embebida
- La gestion principal del owner ahora ocurre en `Laco Prov Admin`
- La app lista solicitudes por estado: `Pending`, `Approved` y `Declined`
- La vista de detalle permite revisar negocio, contacto, ubicacion, geodatos, datos fiscales/bancarios y activos
- `Aprobar` crea el `provider_profile` y mueve la solicitud a `approved`
- `Declinar` exige motivo y mueve la solicitud a `declined`

## Aprobacion manual complementaria
### Consola ligera local
- Existe una interfaz local ligera en [provider_approval_console.py](/d:/development/lacocheraplace.com/scripts/provider_approval_console.py)
- Permite pegar el cuerpo del email, parsear campos, revisar datos, guardar borradores privados y decidir `aprobar` o `declinar`
- Se ejecuta asi:

```powershell
& "C:\Users\Meeguel\AppData\Local\Programs\Python\Python314\python.exe" scripts/provider_approval_console.py
```

- Luego abrir en navegador:

```text
http://127.0.0.1:8765
```

- Los borradores privados se guardan en `private-data/provider-approvals/`

### Paso 1. Revisar la solicitud
- Confirmar que los datos clave existen
- Confirmar consentimiento y categorias
- Corregir inconsistencias antes de aprobar
- Si el nombre visible en catalogo debe diferir del nombre comercial, completar `catalog_vendor_name`

### Paso 2. Preparar JSON aprobado
- Copiar la solicitud a un JSON estructurado
- Usar como referencia [provider_application_approved_example.json](/d:/development/lacocheraplace.com/sample-data/provider_application_approved_example.json)
- Para aprobaciones reales, partir de [provider_application_approval_template.json](/d:/development/lacocheraplace.com/sample-data/provider_application_approval_template.json) y pegar los datos que lleguen por email

### Paso 3. Geocodificar y crear el perfil
Variables necesarias:
- `SHOPIFY_STORE`
- `SHOPIFY_ADMIN_TOKEN`
- `GOOGLE_MAPS_BROWSER_API_KEY` opcional para autocomplete publico del formulario. Debe ser una browser key restringida por referrer
- `GOOGLE_MAPS_API_KEY` solo si el JSON aprobado no trae `latitude` y `longitude`

Dry run de definicion:
```powershell
python scripts/provider_approval_workflow.py definition
```

Crear definicion en Shopify:
```powershell
python scripts/provider_approval_workflow.py definition --execute
```

Dry run de aprobacion:
```powershell
python scripts/provider_approval_workflow.py approve --input sample-data/provider_application_approved_example.json
```

Si el JSON aprobado ya incluye `google_place_id`, `latitude` y `longitude`, el helper reutiliza esos valores y no necesita geocodificar.

Crear metaobject aprobado:
```powershell
python scripts/provider_approval_workflow.py approve --input sample-data/provider_application_approved_example.json --execute
```

## Resultado esperado tras aprobar
- La solicitud deja `pending` y pasa a `approved`
- Existe un `provider_profile` con `status = approved`
- El proveedor tiene coordenadas persistidas
- El equipo ya puede usar ese perfil para:
  - geolocalizacion
  - directorios enriquecidos
  - reputacion y valoraciones futuras
  - compatibilidad progresiva con el catalogo existente

## Resultado esperado tras declinar
- La solicitud deja `pending` y pasa a `declined`
- Se conserva el detalle de la solicitud
- Se guarda `decline_reason`
- No se crea `provider_profile`

## Limitaciones conocidas
- La app embebida está alojada en `https://admin.lacocheraplace.com`; requiere Passenger y MySQL. Para operaciones Shopify puede usar una sesión offline o el token por client credentials configurado en la app.
- El formulario publico no crea paginas ni recursos de Shopify por si solo
- El formulario adjunta un logo obligatorio y hasta seis fotos para el book. Admite JPG, PNG y WebP de hasta 5 MB por archivo; la app los guarda en Shopify Files y persiste sus URLs en la solicitud.
- El email sigue existiendo como respaldo temporal
- El storefront actual sigue resolviendo la oferta principalmente por `product.vendor`
- La union fuerte entre catalogo y perfil enriquecido debe basarse en `provider_slug`
- Las sugerencias requieren que la browser key tenga habilitadas Maps JavaScript API y Places API (New), y restricciones HTTP para `lacocheraplace.com`, `www.lacocheraplace.com` y el dominio `myshopify.com` de la tienda.
- Pendiente de validar por Ches: una solicitud completa desde el storefront, incluida la carga de logo y galería. La prueba debe confirmar que la solicitud aparece en `Laco Prov Admin` como `pending`.

## Siguiente evolucion recomendada
- [ ] Migrar la autenticación de proveedores a Shopify Customer Accounts y autorización lógica `provider`, según la decisión de arquitectura del 2026-11-17.
- Desplegar la custom app a una URL estable para eliminar dependencia de tuneles temporales
- Añadir notificacion opcional al proveedor tras `approved` o `declined`
- Sustituir gradualmente directorios basados solo en `vendor` por lecturas de `provider_profile`
- Implementar geolocalizacion de proveedores cercanos usando `latitude` y `longitude`
