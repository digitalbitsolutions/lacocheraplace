# TASKS

## Estado
- Proyecto: `lacocheraplace.com`
- Owner de negocio: `Ches`
- Dev responsable: `Meeguel`
- Asistente tecnico: `Codex`
- Theme base de trabajo: `theme-dawn-export`
- App admin base: `shopify-provider-admin`
- Rama activa: `audit/peru-currency`
- Modo actual: trabajo local primero, despliegue solo tras aprobacion
- Ultimo hito confirmado: `asignacion de imagenes alojadas en Shopify Files a los 9 productos carwash existentes`
- Iniciativa activa: `catalogo piloto carwash de Ches con checkout Shopify nativo`
- Ultimo despliegue tecnico: `localizacion Peru de proveedores y precheck` desplegada en theme/app el `2026-09-01`; precios PEN siguen pendientes de Ches
- Piloto Detailing Center: provider profile y cinco servicios con precios PEN creados y publicados en `Online Store` el `2026-09-01`; URLs verificadas HTTP 200, pendientes de datos reales, imágenes y QA visual

## Plan Home final Ches (2026-06-01)
Objetivo: implementar el diseno final del Home (excepto Hero), en secciones nativas Shopify y editables desde customizer.

### Alcance confirmado
- No tocar Hero (`image_banner`).
- Jerarquia objetivo despues del Hero:
- `Categorias principales`
- `Servicios destacados`
- `Talleres destacados`
- `Productos y accesorios destacados`
- `Opiniones de clientes`
- `CTA proveedores`
- `Ultimos articulos del blog`

### Implementacion ejecutada (local)
- Nueva seccion `theme-dawn-export/sections/lc-home-categories.liquid`:
- grid responsive con blocks editables (icono texto, nombre, enlace).
- Nueva seccion `theme-dawn-export/sections/lc-home-featured-services.liquid`:
- carrusel horizontal con imagen, badge opcional, nombre, precio, rating, ciudad y proveedor.
- Nueva seccion `theme-dawn-export/sections/lc-home-provider-cta.liquid`:
- card CTA horizontal con titulo, texto y boton editable.
- Reordenado `theme-dawn-export/templates/index.json` para respetar la secuencia final sin alterar `image_banner`.
- Reuso de secciones existentes:
- `home-category-provider-logos-slider` para talleres destacados.
- `home-featured-providers-strip` para productos/accesorios destacados.
- `home-testimonials` para opiniones.
- `featured-blog` para ultimos articulos del blog.

### Siguiente paso operativo
- Validacion visual en preview (desktop/tablet/mobile) y ajuste fino de tipografia, espaciados y enlaces del customizer si Ches pide micro-cambios.

## Nuevo plan aprobado (2026-05-14): arquitectura por tipo de flujo
Objetivo: separar fichas/experiencias de producto-servicio por `flow_type` sin hardcode y administrable desde Shopify Admin.

### Diagnostico
- Estado actual con reglas mixtas en theme (tags + condicionales) no escala bien para 12 categorias con modelos distintos.
- Se requiere una capa de orquestacion unica para decidir interfaz/CTA/validaciones por producto.

### Decision de arquitectura
- Fuente de verdad: metafields de producto (`namespace: lcp`).
- Soporte: colecciones para navegacion y descubrimiento.
- Legacy temporal: tags solo como compatibilidad durante migracion.

### Matriz anti-hardcode (resumen)
- No usar: `title`, `handle`, `collection` para decidir flujo.
- Si usar: `product.metafields.lcp.flow_type` + `lcp.subflow_mode` + `lcp.form_schema`.

### Metafields requeridos (v1)
- `lcp.flow_type`
- `lcp.service_category`
- `lcp.subflow_mode`
- `lcp.cta_primary_label`
- `lcp.cta_primary_action`
- `lcp.requires_vehicle_data`
- `lcp.requires_photos`
- `lcp.requires_schedule`
- `lcp.form_schema`
- `lcp.whatsapp_phone`
- `lcp.price_label_from`
- `lcp.is_used_or_clearance`

### Archivos objetivo para implementacion (siguiente etapa, aun sin ejecutar)
- Modificar: `sections/main-product.liquid` (entrypoint + router)
- Crear:
- `snippets/lcp-product-flow-router.liquid`
- `snippets/lcp-flow-ecommerce.liquid`
- `snippets/lcp-flow-reserva-directa.liquid`
- `snippets/lcp-flow-cotizacion.liquid`
- `snippets/lcp-flow-lead-generation.liquid`
- `snippets/lcp-flow-urgente.liquid`
- `snippets/lcp-flow-hibrido.liquid`
- `snippets/lcp-service-fields-dynamic.liquid`

### Fases de implementacion
- Fase A: contrato de metafields y mapeo por categoria.
- Fase B: router minimo (`ecommerce` + `cotizacion`) bajo feature flag.
- Fase C: `reserva_directa`, `hibrido`, `urgente`, `lead_generation`.
- Fase D: QA responsive + WCAG + hardening visual premium.
- Fase E: migracion de catalogo y retiro progresivo de legacy.

### Riesgos clave
- Regresion en checkout nativo.
- Coexistencia temporal tags/metafields.
- Complejidad de hibridos.

### Rollback
- Feature flag `lcp_enable_flow_router` para desactivar router.
- Revertir por lote/commit sin mezclar nuevos cambios.
- Mantener compatibilidad legacy hasta cierre de migracion.

### Criterios de aceptacion
- UI correcta por `flow_type`.
- `ecommerce` mantiene checkout Shopify nativo intacto.
- `cotizacion/lead/urgente` sin compra directa.
- Hibridos resuelven por `subflow_mode`.
- Cumplimiento responsive + accesibilidad base.

## Reglas de ejecucion
- No tocar theme publicado sin aprobacion explicita
- Todo cambio empieza en local
- Cada bloque importante se revisa visualmente antes de seguir
- Cada cambio debe poder revertirse
- No romper flujo actual de servicios consultivos ni productos fisicos
- Activar el nuevo flujo solo por opt-in de producto (`service.purchase_flow`)
- Prioridad inmediata: resolver el piloto carwash de Ches de forma nativa en Shopify, sin tuneles ni dependencias externas para checkout
- Si aparece un obstaculo de arquitectura, datos, checkout, privacidad o Shopify Admin, se pausa y se decide entre Codex y Meeguel antes de ejecutar
- Regla de catalogo visual (obligatoria): cada producto debe mantener `6` imagenes en total (`1` principal + `5` de galeria) para consistencia de storefront y QA

## Flujo de trabajo
1. Auditar la zona a modificar
2. Definir cambio pequeno y visible
3. Implementar en local
4. Revisar diff
5. Validar funcional y visualmente en theme borrador o preview
6. Aprobar o revertir

## Backlog previo (historial)
- [x] Extraer theme actual en local
- [x] Auditar estructura general del theme
- [x] Detectar gap entre e-commerce y marketplace de servicios
- [x] Auditar homepage en detalle
- [x] Definir arquitectura homepage tipo marketplace
- [~] Redisenar homepage sin romper contenido actual
- [ ] Transformar ficha de producto a ficha de servicio
- [ ] Definir modelo de talleres/proveedores
- [ ] Reducir elementos de carrito clasico donde no aplique
- [ ] Preparar flujo de preview seguro

## Epic activo: Validacion de vehiculo y compra guiada (v1)
Objetivo: mover un subconjunto de servicios al flujo de compra guiada con validacion por matricula, sin romper lo existente.

Nota de prioridad: este epic queda en pausa operativa para no mezclarlo con el piloto carwash de Ches. No se elimina ni se revierte; se retoma despues de validar el catalogo carwash y su checkout nativo.

### Alcance funcional confirmado
- [x] Pais objetivo original v1: `Espana` (epic pausado; debe revalidarse para Peru antes de retomarlo)
- [x] Taxonomia v1: `moto`, `coche`, `SUV`, `furgon` con tallas `S/M/L`
- [x] Precio final por variante nativa Shopify `familia + talla`
- [x] Compatibilidad por existencia de variante; variante ausente = no compatible
- [x] Persistencia operativa en DB propia de app (no metaobjects para PII/lookup)

### Lote 1: Contrato de datos y base tecnica (backend)
- [x] Definir adaptador `lookupByPlate` desacoplado de vendor
- [x] Extender `schema.prisma` con modelos equivalentes a:
- [x] `customer_contact`
- [x] `vehicle`
- [x] `vehicle_lookup_log`
- [x] `service_precheck`
- [x] `order_vehicle_link`
- [x] Crear migracion y documentar estrategia de rollback de esquema
- [x] Criterio de salida: schema compilado + migracion revisable + sin impacto en rutas actuales
- [x] Resolver drift local de `prisma/dev.sqlite` antes de ejecutar `prisma migrate dev` de forma normal

### Lote 2: Endpoint publico de precheck (app proxy)
- [x] Crear `POST /apps/service-precheck` en app existente
- [x] Normalizar matricula espanola (validas e invalidas)
- [x] Ejecutar lookup externo via adaptador
- [x] Clasificar `familia + talla`
- [x] Resolver compatibilidad contra variantes del producto
- [x] Persistir precheck y devolver payload de UI
- [x] Criterio de salida: endpoint estable con respuestas para `ok`, `incompatible`, `unverified`

### Lote 3: Catalogo Shopify opt-in
- [x] Crear metafield de producto `service.purchase_flow` (gestionado desde app admin)
- [x] Soportar valores `consultative` y `vehicle_precheck_checkout`
- [x] Preparar subconjunto piloto de servicios con variantes `familia + talla`
- [x] Mantener servicios no opt-in en flujo consultivo actual (default `consultative`)
- [~] Criterio de salida: piloto pequeno activo y reversible por metafield

### Lote QA: Catalogo de proveedores para buscador y directorios
- [x] Recuperar app embebida `Laco Prov Admin` con tunnel temporal operativo
- [x] Aprobar en lote solicitudes de proveedor de prueba para crear `provider_profile`
- [x] Ampliar scopes de app a `read_products` y `write_products`
- [x] Preparar semilla de solicitudes/proveedores para pruebas masivas (`scripts/seed_provider_requests_and_profiles.cjs`)
- [x] Confirmar regla de catalogo: todo producto de prueba debe llevar `vendor` asignado a un proveedor
- [~] Crear catalogo semilla de productos por categoria y proveedor para probar filtros del Hero
- [ ] Documentar estrategia de limpieza del catalogo QA una vez termine la validacion

### Acceso operativo actual a `Laco Prov Admin`
- La entrada correcta para el equipo no es la URL publica del tunnel pegada directamente en el navegador.
- El acceso operativo debe hacerse desde Shopify Admin: `https://admin.shopify.com/store/lacocheraplace/apps`
- Dentro de `Apps`, abrir `Laco Prov Admin`.
- En la ficha de la app, usar el boton `Abrir app`.
- Si Shopify muestra la pantalla de revision/permisos de una app no publicada, pulsar `Actualizar`.
- La pantalla objetivo correcta es la consola embebida `Solicitudes de proveedores`.
- Referencia operativa validada en `Manual La cochera.docx` bajo `D:\development\assets\lacocheraplace\`.

### App online en hosting estable
- [x] Definir URL estable: `https://admin.lacocheraplace.com`
- [x] Desplegar app Remix en cPanel/CloudLinux con Node.js 22 + Passenger
- [x] Migrar persistencia de SQLite local a MySQL alojado
- [x] Actualizar `application_url`, redirects, app proxy y webhooks a URL fija
- [x] Publicar release Shopify `laco-prov-admin-18` con URL estable
- [x] Reautorizar la app tras reconstruir la base para regenerar la sesion offline
- [x] Validar app proxy contra la sesion MySQL (`providers-nearby` HTTP 200)
- [x] Retirar `X-Frame-Options: SAMEORIGIN` del dominio para permitir el iframe de Shopify Admin
- [ ] Validar acceso owner a `/app/purchase-flow` desde Shopify Admin
- [ ] Ejecutar lote separado de actualizacion de dependencias: auditoria inicial de produccion con `29` avisos (`1` critico transitivo)

### Evolución: identidad nativa de proveedores

- [ ] Migrar el portal de proveedores desde enlaces/cookie propia a Shopify Customer Accounts.
- [ ] Modelar una autorización lógica `provider` vinculada al `Customer ID` y `provider_profile`; no usar roles de Shopify Admin para proveedores externos.
- [x] Configurar Customer Account API y el callback del portal; quedan pendientes la activación de Customer Accounts y la reautorización de `read_customers,write_customers`.
- [~] Habilitar catálogo aislado en el portal: creación en borrador y edición de productos propios por `catalog_vendor_name`; desplegado el 2026-11-24, pendiente QA funcional con un proveedor autenticado.
- [ ] Migrar y deduplicar proveedores aprobados por correo antes de retirar `ProviderPortalInvite` y `ProviderPortalSession`.
- Referencia y contrato: `project-docs/provider-registration-workflow.md`, sección “Decisión de arquitectura de autenticación (2026-11-17)”.

## Epic activo inmediato: Catalogo carwash Ches + checkout Shopify nativo
Objetivo: transformar el documento `DESCRIPCION DE SERVICIOS.txt` de Ches en un catalogo piloto de servicios Shopify, con checkout solo para servicios de precio cerrado y flujo consultivo para servicios a cotizar.

### Decisiones confirmadas
- [x] Owner de negocio: `Ches`
- [x] Dev: `Meeguel`
- [x] Enfoque: buenas practicas, escalable, global, sin inventar logicas fuera de Shopify
- [x] Plataforma de pago: checkout nativo Shopify si aplica
- [x] Servicios con checkout: `Lavado Completo`, `Lavado Vapor`, `Lavado Salon`, `Motor a Vapor`, `Pulido Faros`
- [x] Servicios sin checkout: `Pulido Pintura`, `Descontaminado`, `Ceramico Carpro`, `Cueros / Aros`
- [x] Variantes visibles: `Auto`, `Camioneta SUV`, `Camioneta 3 filas`
- [x] Proveedor piloto: `La Cochera Place`
- [x] Mercado objetivo de storefront: `Peru`
- [ ] Precios finales PEN: pendientes de confirmacion de Ches antes de publicar

### Lote C0: Contexto y contrato
- [x] Leer documento de Ches completo
- [x] Registrar cambio de plan: si habra checkout para servicios cerrados
- [x] Actualizar roadmap, contrato operativo y reglas de agente
- [x] Definir criterios de avance por lotes

### Lote C1: Modelo Shopify nativo
- [x] Definir estructura de producto/servicio para CSV importable
- [x] Definir tags globales y colecciones objetivo
- [x] Definir etiqueta de control para distinguir `checkout` vs `consultative`
- [x] Documentar contrato en `project-docs/CARWASH-SHOPIFY-MODEL.md`
- [x] Criterio de salida: modelo revisado antes de crear/importar catalogo

### Lote C2: CSV draft del catalogo Ches
- [x] Crear CSV local en `sample-data/` con 9 servicios
- [x] Mantener productos como `draft` hasta aprobacion
- [x] Crear variantes `Auto`, `Camioneta SUV`, `Camioneta 3 filas` para servicios de precio cerrado
- [x] Marcar servicios consultivos sin compra directa
- [x] Aplicar tags `service-flow-checkout` o `service-flow-consultative`
- [x] Mantener tag `price-pending-pen` hasta aprobacion de Ches
- [x] Criterio de salida: CSV validable e importable sin tocar produccion

### Lote C3: Ficha de servicio Shopify-native
- [x] Revisar estado real de `main-product.liquid`
- [x] Asegurar que servicios de checkout mantienen variante + compra nativa
- [x] Asegurar que servicios consultivos sustituyen compra por formulario/contacto
- [x] No romper productos fisicos ni servicios existentes
- [x] Criterio de salida: preview local/draft con un producto checkout y uno consultivo
- Preview checkout: `https://cs3msy-n8.myshopify.com/products/lavado-completo-la-cochera-place?preview_theme_id=196749918545`
- Preview consultivo: `https://cs3msy-n8.myshopify.com/products/pulido-pintura-la-cochera-place?preview_theme_id=196749918545`
- Preview publico directo checkout: `https://lacocheraplace.com/products/lavado-completo-la-cochera-place`
- Preview publico directo consultivo: `https://lacocheraplace.com/products/pulido-pintura-la-cochera-place`
- Avance: cambios subidos al theme borrador `Codex Preview Homepage Round 3` (`196749918545`) para preparar preview.
- Resuelto: se uso una app Dev Dashboard con client credentials grant para obtener token temporal e importar productos draft.

### Lote C4: Colecciones y navegacion
- [x] Ubicar carwash en coleccion raiz adecuada (`lavado`/`detailing` segun servicio)
- [x] Confirmar que cards de home llevan a colecciones raiz, no a proveedor unico
- [x] Confirmar que proveedor enlaza a vendor collection completa
- [x] Criterio de salida: navegacion coherente servicio -> proveedor -> catalogo
- Produccion verificada HTTP 200: `/collections/lavado`, `/collections/detailing`, `/collections/mantenimiento-ligero` y `/collections/vendors?q=La+Cochera+Place`.

### Lote C5: Validacion y aprobacion
- [x] Importar primero en borrador o staging
- [ ] Revisar precios PEN con Ches
- [ ] Revisar visualmente con Meeguel
- [ ] Publicar solo tras aprobacion explicita
- [ ] Criterio de salida: piloto aprobado o rollback documentado
- Bloqueo Peru: no publicar comercialmente ni retirar `price-pending-pen` hasta aprobacion explicita de precios PEN por Ches.
- Historial pre-Peru: 9 productos se crearon inicialmente como `draft`, con `published_at = null` y tag legado `price-pending-eur`.
- Para preview real, `Lavado Completo` y `Pulido Pintura` quedaron temporalmente en estado `unlisted`; el resto del catalogo sigue en `draft`.
- Historial pre-Peru: los 9 productos carwash quedaron `active` y publicados para preview, manteniendo entonces `price-pending-eur` y precios `0.00`. Este estado no constituye aprobacion comercial en PEN.
- Piloto QA aplicado a `Lavado Completo`: descripcion corta/larga desde documento Ches, nota de tolerancia de estacionamiento y valores numericos heredados `Auto = 50.00`, `Camioneta SUV = 60.00`, `Camioneta 3 filas = 70.00`. No son precios PEN aprobados.
- Historial pre-Peru: en `Lavado Completo` se retiro temporalmente el tag EUR, se agrego `service-checkout-disabled` y el theme bloqueo checkout con CTA consultivo.
- Galeria piloto de `Lavado Completo`: 5 imagenes WebP subidas a Shopify desde `D:\development\assets\lacocheraplace\lavado-completo\toWEBP`; `img-lavado-completo (1).webp` quedo como imagen principal.
- Decision posterior de Ches: `Lavado Completo` vuelve a checkout habilitado. Se retiro `service-checkout-disabled`, se elimino el formulario consultivo para este caso y el boton de compra nativo volvio a mostrarse.
- Asignacion completada (2026-05-08): se vincularon imagenes alojadas en Shopify Files a los 9 productos carwash por `handle` usando `productCreateMedia`.
- Detalle de asignacion (2026-05-08): `Lavado Completo` ya tenia 5 imagenes y se mantuvo sin duplicados; en los otros 8 servicios se agregaron galerias segun mapping operativo.
- Descarga ampliada (2026-05-08): pipeline de imagenes ejecutado con objetivo `120`; resultado `120/120` guardado en logs del modulo `scripts/product-image-pipeline`.
- Subida incremental (2026-05-08): se subieron `47` imagenes nuevas a Shopify Files, omitiendo archivos ya existentes online por nombre.
- Asignacion incremental (2026-05-08): se asignaron imagenes recien subidas a productos existentes sin repetir URLs ya enlazadas por producto.
- Normalizacion final de galeria (2026-05-08): los 9 productos carwash quedaron ajustados a `6` imagenes exactas por producto para revision visual consistente.

### Hoja de ejecucion inmediata C5 (2026-05-07)
- [ ] Paso 1: consolidar matriz final de precios PEN por servicio/variante con validacion explicita de Ches
- [ ] Paso 2: revisar visualmente con Meeguel en preview activa (`196749918545`) al menos 1 servicio checkout y 1 consultivo
- [ ] Paso 3: validar que los servicios consultivos no muestran compra directa y que checkout solo aparece donde corresponde
- [ ] Paso 4: confirmar estado final de tags de control (`service-flow-checkout`, `service-flow-consultative`, `price-pending-pen`) por producto
- [ ] Paso 5: registrar decision final del lote: `aprobado para publicacion controlada` o `rollback documentado`
- Evidencia minima a adjuntar en cierre C5: links de producto revisado + captura/nota de estado por servicio + decision firmada por Ches/Meeguel
- Evidencia agregada (imagenes): productos verificados para revision visual:
- `https://lacocheraplace.com/products/lavado-completo-la-cochera-place`
- `https://lacocheraplace.com/products/lavado-vapor-interior-la-cochera-place`
- `https://lacocheraplace.com/products/lavado-salon-detailing-interior-la-cochera-place`
- `https://lacocheraplace.com/products/motor-a-vapor-la-cochera-place`
- `https://lacocheraplace.com/products/pulido-faros-la-cochera-place`
- `https://lacocheraplace.com/products/pulido-pintura-la-cochera-place`
- `https://lacocheraplace.com/products/descontaminado-pintura-la-cochera-place`
- `https://lacocheraplace.com/products/ceramico-carpro-la-cochera-place`
- `https://lacocheraplace.com/products/cueros-aros-la-cochera-place`
- Referencia visual oficial QA (2026-05-12): `https://www.lacocheraplace.com/products/lavado-completo-la-cochera-place`
- Esta vista queda definida como `vista perfecta` para homogeneizar el resto de productos:
- galeria horizontal con miniaturas visibles
- bloque derecho limpio con titulo, rating, precio/estado segun flujo y CTA principal
- acordeones de contenido (`Descripcion`, `Proceso`) debajo de la galeria
- Regla complementaria de imagenes para homologacion visual: `6` imagenes por producto (`1` principal + `5` galeria).
- Actualizacion home (2026-05-12):
- `Talleres Destacados`: cards con prioridad de imagen `logo_source_url provider_profile` -> `producto de referencia` -> `fallback manual`.
- `Productos y accesorios destacados`: mapeo determinista por card para evitar imagen repetida; cada card apunta a un `provider_product` concreto y usa su `featured_image`.
- Nota operativa QA: el dominio publico puede mostrar cache agresivo. Verificar cambios con query param (`?v=...`) o hard refresh.
- Actualizacion home (2026-05-14):
- `Talleres Destacados` migrado a componente nativo Shopify `multicolumn` para edicion simple desde admin (`image_picker` por bloque).
- Layout fijado a `6` logos en una sola fila en desktop (`columns_desktop: 6`), con swipe en mobile.
- Logos cargados desde `Shopify Files` segun seleccion operativa (primeros 6 de listado QA); reemplazo puntual aplicado: `Santander Auto Care 53` -> `Cordoba Auto Care 52`.

### Lote 4: Ficha de servicio (theme)
- [ ] Actualizar `main-product.liquid` para detectar `vehicle_precheck_checkout`
- [ ] Sustituir bloque consultivo por bloque intake solo en opt-in
- [ ] Pedir `nombre`, `email`, `telefono`, `matricula`
- [ ] Llamar al endpoint de precheck y mostrar resumen verificado
- [ ] Mantener `Anadir al carrito` deshabilitado hasta validacion correcta
- [ ] Seleccionar automaticamente la variante compatible
- [ ] Enviar propiedades: `Matricula`, `Vehiculo`, `Familia`, `Talla`, `_service_precheck_id`
- [ ] Si `incompatible` o `unverified`, bloquear compra y mostrar fallback WhatsApp/contacto
- [ ] Criterio de salida: ficha no rompe productos fisicos ni servicios consultivos

### Lote 5: Trazabilidad de pedidos
- [ ] Implementar webhook `orders/create` en la app
- [ ] Leer `_service_precheck_id` de line item properties
- [ ] Vincular pedido Shopify con `service_precheck` en DB
- [ ] Guardar relacion completa pedido-cliente-vehiculo-servicio
- [ ] Criterio de salida: auditoria end-to-end de una compra piloto

### Lote 6: Infraestructura y cumplimiento
- [ ] Plan de migracion de `sqlite` local a `Postgres` alojado antes de produccion
- [ ] Definir variables y secretos por entorno (dev/staging/prod)
- [ ] Confirmar politicas de retencion y acceso para PII
- [ ] Criterio de salida: entorno estable para activar rollout controlado

## Plan de pruebas (obligatorio por lote)
- [ ] Catalogo Ches: 9 servicios creados como productos Shopify
- [ ] Catalogo Ches: servicios 1-5 con variantes y checkout nativo activo
- [ ] Catalogo Ches: servicios 6-9 sin checkout directo y con CTA/formulario consultivo
- [ ] Catalogo Ches: vendor `La Cochera Place` visible y agrupable
- [ ] Catalogo Ches: precios finales PEN aprobados por Ches antes de publicar
- [ ] Normalizacion de matriculas espanolas validas e invalidas
- [ ] Mapeo externo -> `familia`, `talla`, dimensiones y snapshot persistido
- [ ] Compatible: seleccion de variante correcta y compra habilitada
- [ ] Incompatible: compra bloqueada con fallback visible
- [ ] Reuso de vehiculo ya consultado + nuevo evento en lookup log
- [ ] Webhook: vinculacion de pedido con `_service_precheck_id`
- [ ] Regresion: productos fisicos y servicios `consultative`

## Roadmap de rollout y rollback
- [ ] Rollout 0: backend oscuro sin impacto storefront
- [x] Rollout 1: endpoint activo con logging y sin bloqueo de compra global
- [~] Rollout 2: piloto en subconjunto pequeno de servicios opt-in
- [ ] Rollout 3: ampliar cobertura tras metricas y validacion manual
- [ ] Rollback rapido: volver `service.purchase_flow` a `consultative`
- [ ] Rollback tecnico: revertir lote por commit sin mezclar features nuevas

## Preview activa
- Theme borrador: `Codex Preview Homepage Round 3`
- Theme ID: `196749918545`
- Preview URL: `https://cs3msy-n8.myshopify.com?preview_theme_id=196749918545`
- Editor URL: `https://cs3msy-n8.myshopify.com/admin/themes/196749918545/editor`
- Nota: al retomar, validar visualmente esta preview antes de abrir una nueva linea de trabajo

## Runbook despliegue theme live (validado 2026-06-03)
- Contexto real confirmado:
- Store base original: `cs3msy-n8.myshopify.com`
- Theme live confirmado: `Codex Preview Homepage Round 3` (`196749918545`)
- Metodo que funciono desde este equipo:
- `Shopify CLI` local (`4.1.0`) con sesion ya autenticada del owner
- Instalacion usada:
- `npm install -g @shopify/cli@latest`
- Comandos validados:
- `shopify theme info --path theme-dawn-export`
- `shopify theme list --store cs3msy-n8.myshopify.com`
- `shopify theme push --store cs3msy-n8.myshopify.com --theme 196749918545 --path theme-dawn-export --only <ruta> --allow-live --nodelete`
- `shopify theme pull --store cs3msy-n8.myshopify.com --theme 196749918545 --path .tmp-theme-pull --only <ruta> --nodelete`
- Ubicacion de sesion/config CLI detectada en Windows:
- `%APPDATA%\\shopify-cli-store-nodejs\\Config\\config.json`
- `%APPDATA%\\shopify-cli-theme-conf-nodejs\\Config\\config.json`
- `%APPDATA%\\shopify-app-account-info-nodejs\\Config\\config.json`
- Regla operativa:
- Para cambios pequenos en live, subir solo los archivos necesarios con `--only`.
- Despues de push, comprobar storefront real y, si hay duda, hacer `theme pull` puntual para contrastar remoto vs local.
- Validacion hero geolocalizado (2026-06-08):
- Archivo afectado: `theme-dawn-export/sections/image-banner.liquid`
- Se retiro el CTA secundario `Usar mi ubicacion`; el flujo queda centralizado en el boton principal del hero.
- El submit del hero ahora evita dobles envios, reutiliza una sola peticion de geolocalizacion y redirige directamente con `lat`, `lng` y `distance_km` cuando hay coordenadas validas.
- Se diferencian errores de permiso denegado, timeout y ubicacion no disponible para evitar el falso mensaje tras aceptar permiso.
- Validado online por usuario/Ches en el dominio original tras push incremental al theme live `196749918545`.

## Incidencia Shopify 2026-06-03
- Fecha del incidente: `2026-06-03`
- Fuente oficial: `https://www.shopifystatus.com/`
- Incidente oficial detectado:
- `Some merchants and customers may encounter issues with with one or more of the following: admins, checkouts, storefronts, Retail POS. Access to Support also impacted.`
- Linea temporal oficial relevante:
- `09:27 EDT` Investigating: problemas en admin, Retail POS, storefronts y checkouts.
- `10:37 EDT` Identified: problema identificado y mitigaciones en curso.
- `11:31 EDT` Monitoring: resuelto y monitorizado.
- `12:38 EDT` y `14:00 EDT` seguian monitorizando.
- `15:13 EDT` Update: issue resolved, monitoring continued.
- Impacto observado en este proyecto:
- El admin de Shopify cargaba de forma intermitente.
- El storefront publico llego a mostrar `This store does not exist`.
- El fallo podia parecer de DNS/dominio aunque era infraestructura Shopify.
- Leccion operativa:
- Si vuelve a aparecer `This store does not exist` o fallos simultaneos en admin/storefront el mismo dia, comprobar primero `shopifystatus.com` antes de asumir error de dominio, tema o configuracion local.

## Commits de referencia
- `335f889` baseline local del proyecto
- `8ffc73b` homepage round 1 marketplace positioning
- `1762372` organize docs and add shopify marketplace skill
- `828f848` homepage round 2 navigation and providers
- `c280404` homepage round 3 providers emphasis
- `12fe1e6` DBS credit link en footer
- `07d20fe` lote 1 contrato de datos + migracion prisma
- `641692a` update docs lote 1 + rollback notes
- `c639114` lote 2 endpoint app proxy `service-precheck`
- `dee1061` adaptador real configurable de lookup por matricula

## Registro de decisiones
- El proyecto se tratara como plataforma en construccion, no como tienda Shopify clasica
- La prioridad inicial es UX marketplace de servicios
- No se subira nada a produccion sin revision del propietario
- La iniciativa de compra guiada por matricula es un lote independiente dentro de ficha de servicio
- El lookup sin verificacion bloquea compra online para servicios opt-in
- El catalogo de pruebas para proveedores debe seguir la misma regla de storefront actual: resolver oferta por `product.vendor` y no dejar productos huerfanos de proveedor

## Estandar editorial de Blog (2026-05-16)
- [x] Definir estilo y layout oficial para articulos del blog, validado por Ches
- [x] Aplicar estilo en template nativo (`main-article`) y CSS de articulo (`section-blog-post.css`)
- [x] Publicar articulo de referencia con este estandar:
- `https://lacocheraplace.com/blogs/noticias/cuanto-cuesta-detailing-barcelona-2026`

### Patron visual aprobado
- Cabecera editorial: fecha superior, titulo dominante, metadata compacta con tiempo de lectura.
- Hero principal del articulo visible inmediatamente bajo el titulo.
- Cuerpo con jerarquia clara (`h3` numerados), ritmo tipografico y espaciado amplio.
- Soporte nativo para tabla comparativa y bloque en rejilla (`.article-grid`) dentro del contenido.
- Cierre con enlaces internos y externos orientados a conversion.

### Regla operativa para siguientes articulos
- Todo nuevo articulo SEO debe respetar este layout base.
- Las imagenes se suben en formato `webp`.
- El contenido se publica inicialmente en borrador para revision de Ches, salvo instruccion explicita de publicar.

## Tarea segura: revision y actualizacion de scopes Shopify (2026-05-13)
Estado: completado en modo seguro (sin cambios destructivos).

### Estado actual encontrado
- Archivo principal de configuracion de app: `shopify-provider-admin/shopify.app.toml`
- Archivo web detectado: `shopify-provider-admin/shopify.web.toml`
- Archivo de entorno app detectado: `shopify-provider-admin/.env`
- Documento operativo usado: `project-docs/TASKS.md`

### Archivo donde se gestionan los scopes
- Fuente de verdad para Managed Install / Shopify CLI: `shopify-provider-admin/shopify.app.toml` en la seccion `[access_scopes]`.
- Seccion encontrada:
- `scopes = "read_metaobjects,write_metaobjects,read_metaobject_definitions,write_metaobject_definitions,write_app_proxy,read_products,write_products,read_files,write_files"`

### Scopes actuales
- En `shopify.app.toml`:
- `read_metaobjects`
- `write_metaobjects`
- `read_metaobject_definitions`
- `write_metaobject_definitions`
- `write_app_proxy`
- `read_products`
- `write_products`
- `read_files`
- `write_files`
- En `shopify-provider-admin/.env` (`SCOPES`):
- `read_metaobject_definitions`
- `read_metaobjects`
- `write_app_proxy`
- `write_metaobject_definitions`
- `write_metaobjects`
- `read_products`
- `write_products`

### Scopes propuestos
- Objetivo de gestion de productos ya cubierto:
- `read_products`
- `write_products`
- No se requiere agregar ni eliminar scopes para cumplir este objetivo.
- No se detectan duplicados.

### Sincronizacion TOML vs .env
- `SCOPES` en `.env` no incluye actualmente `read_files` y `write_files`, que si existen en `shopify.app.toml`.
- Recomendacion: mantener ambos sincronizados para evitar diferencias entre runtime local y configuracion declarativa.
- Como no es necesario para el objetivo de productos y puede impactar comportamiento local, se deja como accion pendiente controlada (sin tocar credenciales).

### Pasos para aplicar cambio (cuando si haya cambio de scopes)
1. Modificar `shopify-provider-admin/shopify.app.toml` en `[access_scopes]`.
2. Ejecutar `shopify app deploy`.
3. Abrir la app en Shopify.
4. Reautorizar permisos.
5. Validar con `shopify app info`.

### Nota importante
- Cuando la app usa Shopify Managed Install / Shopify CLI, los permisos se cambian desde el TOML y despliegue CLI, no desde el dashboard web nuevo de Shopify.

### Plan de rollback
1. Restaurar los scopes anteriores en `shopify-provider-admin/shopify.app.toml`.
2. Ejecutar nuevamente `shopify app deploy`.
3. Reinstalar o reautorizar la app si Shopify lo solicita.

### Implementacion ejecutada
- No se modifico `shopify-provider-admin/shopify.app.toml` porque el objetivo (`read_products`, `write_products`) ya estaba aplicado.
- Se documenta el estado real y el procedimiento seguro para cambios futuros.
- Confirmacion operativa: como no hubo cambio de scopes en esta ejecucion, no se requiere reinstalar ni reautorizar ahora.

## Solicitud Ches: nuevas categorias/colecciones nativas Shopify (2026-05-13)
- [x] Definir implementacion nativa Shopify para:
- `Productos usados y liquidaciones`
- `Renta de Espacios y Herramientas para Automocion`
- [x] Documentar ejecucion en Admin sin recursos externos:
- ver `project-docs/COLLECTIONS-CHES-NATIVAS.md`
- [ ] Ejecutar en Shopify Admin la creacion de ambas smart collections por tag.
- [ ] Validar URLs:
- `/collections/productos-usados-y-liquidaciones`
- `/collections/renta-de-espacios-y-herramientas-para-automocion`

## Cierre operativo home/colecciones (2026-05-13)
- [x] Reintegrar homepage a patron de cards por coleccion (no listado directo de productos)
- [x] Agregar las dos nuevas categorias al selector de servicios del hero:
- `productos-usados-y-liquidaciones`
- `renta-de-espacios-y-herramientas-para-automocion`
- [x] Agregar las dos nuevas cards en `multicolumn` de home con enlace nativo a coleccion
- [x] Corregir cards sin imagen en frontend asignando `image` en `templates/index.json`
- [x] Subir cambios al theme activo:
- `Codex Preview Hero Select` (`198115623249`)
- [x] Regla de deduplicacion para sembrado de productos/proveedores:
- clave canonical `service_key` via tag `service_key:<slug>`
- evitar creacion duplicada si el `service_key` ya existe en catalogo

### Nota de estado
- El home vuelve a mostrar categorias de servicio como cards (estilo previo), incluyendo las 2 nuevas solicitadas.
- La logica dinamica por producto se conserva como experimento local en `theme-dawn-export/sections/home-services-dynamic.liquid`, pero no queda activa en el template de home actual.

## Runbook bloqueo API/token Shopify (2026-05-13)
Estado: documentado y validado en ejecucion real.

### Objetivo
Evitar bloqueos por credenciales Shopify Admin API y tener recuperacion operativa rapida.

### Regla de dominio (critica)
- Para token por Client Credentials Grant, usar dominio OAuth canonico:
- `SHOPIFY_SHOP=lacocheraplace.myshopify.com`
- No usar dominios alternos para el endpoint OAuth aunque GraphQL responda con otro `myshopifyDomain`.

### Flujo oficial implementado (Dev Dashboard 2026)
- Endpoint:
- `POST https://${SHOPIFY_SHOP}/admin/oauth/access_token`
- Body `application/x-www-form-urlencoded`:
- `grant_type=client_credentials`
- `client_id=${SHOPIFY_CLIENT_ID}`
- `client_secret=${SHOPIFY_CLIENT_SECRET}`
- Respuesta esperada:
- `access_token`
- `expires_in`
- `scope` (o `scopes`)

### Helpers implementados
- `scripts/lib/shopify-auth.cjs`
- `getShopifyAccessToken()`: solicita token, cachea en memoria y renueva antes de expirar.
- `shopifyGraphQL(query, variables)`: wrapper Admin GraphQL con `X-Shopify-Access-Token`.
- `verifyShopifyConnection()`: valida conectividad con query `shop { name myshopifyDomain }`.
- `scripts/verify_shopify_auth.cjs`: verificacion operativa del flujo completo.

### Variables de entorno recomendadas
- `SHOPIFY_SHOP=lacocheraplace.myshopify.com`
- `SHOPIFY_CLIENT_ID=...`
- `SHOPIFY_CLIENT_SECRET=...`
- `SHOPIFY_API_VERSION=2026-04` (o la vigente del script)

### Compatibilidad legacy
- `SHOPIFY_ADMIN_TOKEN` queda como fallback opcional, no obligatorio.
- Para habilitar fallback legacy de forma explicita:
- `SHOPIFY_ENABLE_LEGACY_FALLBACK=true`

### Comando de verificacion rapida
- `node scripts/verify_shopify_auth.cjs --env-file private-data/shopify-admin.env`
- Debe mostrar:
- token obtenido correctamente
- `expires_in`
- `scopes`
- resultado query: `shop.name` y `shop.myshopifyDomain`

### Diagnostico rapido de errores
- `404` en `/admin/oauth/access_token`:
- revisar `SHOPIFY_SHOP` (dominio OAuth incorrecto).
- `401` en GraphQL:
- revisar `SHOPIFY_CLIENT_ID/SHOPIFY_CLIENT_SECRET` o scopes publicados.
- Token ok pero mapeo 0:
- revisar correspondencia entre manifest y `provider_profile` reales (slug/vendor).

## Cierre UI contacto/como-funciona (2026-05-21)
- [x] Alinear visual del banner CTA inferior de `/pages/contact` con referencia de `/pages/como-funciona`.
- [x] Ajustar barra multicolumna inferior (fondo, separadores, espaciado y tipografia).
- [x] Eliminar bloque lateral de mapa + redes en contacto por solicitud de producto.
- [x] Corregir alineacion horizontal de iconos en la franja inferior (misma altura entre columnas).
- [x] Publicar cambios al theme live `Codex Preview Homepage Round 3` (`196749918545`).

## Contexto imagenes Home - Talleres Destacados (2026-05-26)
- [x] Confirmado: los 16 assets de `theme-dawn-export/assets/provider-image-candidates` se usan en formato `webp` cuadrado (`1600x1600`) para flujo de subida.
- [x] Confirmado por usuario: imagenes ya subidas al servidor de Shopify.
- [x] Fuente de verdad de asignaciones registrada en:
- `project-docs/exports/home-featured-workshops-slider-images-2026-05-26.json`
- [x] Prioridad operativa para cards principales del slider Home:
- `Mantenimiento rapido` -> `gracia-garage-tools-candidate-01-cambio-aceite.webp`
- `Renta de espacios` -> `poblenou-box-rental-candidate-04-box-servicio-pexels.webp`
- `Usados y liquidaciones` -> `sants-liquidaciones-auto-candidate-01-servicio-tramitacion-cambio-titularidad.webp`
- `Vehiculos de ocasion` -> `eixample-ocasion-motor-candidate-01-vehiculo-ocasion.webp`

## Implementacion final slider Home (2026-05-26)
- [x] Theme live confirmado para despliegues directos: `Codex Preview Homepage Round 3` (`196749918545`).
- [x] El slider `Talleres Destacados` usa primero imagen de Shopify Files en bloque (`image_picker`) y deja asset theme como fallback.
- [x] Comportamiento visual aplicado al slider:
- imagen cuadrada, `object-fit: cover`, y aumento aproximado del 30% en frontend (`16.6rem`).
- [x] Navegacion aplicada en todos los bloques del slider:
- cada card apunta a su vendor listing nativo:
- `/collections/vendors?q={Nombre+Proveedor}`
- [x] Zonas clicables activas por card:
- categoria, imagen y nombre de proveedor.
- [x] Encabezado dinamico en pagina vendor:
- `Servicios de {Proveedor}` cuando la ruta es `/collections/vendors?q=...`.
- [x] Seccion donde se renderiza el encabezado vendor:
- `theme-dawn-export/sections/main-collection-product-grid.liquid`

## Lote Chiclayo: perfiles de proveedores (2026-09-07)
- [x] Investigar y normalizar 12 candidatos de la provincia de Chiclayo, Lambayeque.
- [x] Cargar los 12 `provider_profile` como aprobados, sin sustituir proveedores existentes.
- [x] Confirmar en produccion que el app proxy devuelve los 12 perfiles.
- [ ] Recibir y validar oferta comercial, precios PEN y disponibilidad de cada proveedor antes de crear productos.
- [x] Cargar 22 ofertas investigadas como productos `DRAFT`, con `vendor`, categoria normalizada, fuente y estado de verificacion (`2026-09-07`).
- [x] Modelar por separado en Baterias USCAY la venta, instalacion y delivery de baterias.
- [ ] Completar precios PEN, cobertura, duracion y condiciones comerciales; los 22 borradores no estan publicados ni son comprables.
- [ ] Publicar solo las ofertas que el proveedor confirme expresamente.
- [x] Asignar una imagen demostrativa de categoria a los 22 servicios de Chiclayo, reutilizando recursos ya alojados en Shopify (`2026-09-07`).
- [x] Asignar imagen demostrativa coherente a las 12 fichas `provider_profile` desde el backend productivo (`2026-09-07`).
- [x] Preparar y validar localmente la pantalla owner `Imágenes proveedores` para aplicar esas 12 asignaciones desde la sesion de la app (`2026-09-07`).
- [x] Desplegar la pantalla `Imágenes proveedores` en `admin.lacocheraplace.com` y ejecutar las 12 asignaciones mediante la sesion offline de la app (`2026-09-07`).
- [x] Publicar para revisión visual el servicio demostrativo `Equipamiento automotriz` de Ricar Multicenter; URL pública: `/products/equipamiento-automotriz-ricar-multicenter` (`2026-09-07`).
- [x] Corregir la codificación de los textos fijos de descripción en las 22 ofertas de Chiclayo (`Fuente de verificación` y `Estado de verificación`) (`2026-09-07`).
- [x] Configurar `Equipamiento automotriz — Ricar Multicenter` como flujo consultivo con metadatos `lcp.flow_type`, `lcp.whatsapp_phone`, `lcp.whatsapp_message` y `lcp.cta_primary_label`; la ficha muestra WhatsApp y no permite compra (`2026-09-07`).
- [ ] Validar visualmente esa ficha pública y decidir si se publica el resto del lote.
- [ ] Sustituir las imagenes demostrativas por logos/fotos con autorizacion de uso antes de publicacion comercial.
- [ ] Contactar antes de publicar a los tres perfiles `needs_contact`: Baterias USCAY, Comercio & Cia - Llantas y CARROCERIAS HERRERA.

## Próxima sesión: descubrimiento local y fichas de proveedor
- [ ] Incorporar buscador por ciudad y dirección con Google Places Autocomplete, limitado inicialmente a Perú; el resultado debe orientar al cliente hacia proveedores cercanos.
- [ ] Definir la configuración segura de la clave de Google Maps/Places y las restricciones de dominio antes de activar el buscador en producción.
- [ ] Hacer enlazable el nombre del proveedor que se muestra sobre la imagen en las fichas de producto o servicio; debe abrir una ruta pública válida con todos sus productos y servicios.
- [ ] Sustituir el enlace de vendor no soportado (`/collections/vendors?q=…`, que devuelve 404 en el tema actual) por la plantilla pública de catálogo de proveedor que se implemente.
- [ ] Criterio de validación: probar búsqueda por ciudad, dirección sugerida y ficha de proveedor en escritorio y móvil.

## Siguiente lote: catálogo y disponibilidad del proveedor (registrado 2026-12-02)

### Requisitos confirmados
- [x] El login exclusivo de proveedor abre `/provider` como dashboard
  predeterminado; no se concede acceso a Shopify Admin (`2026-12-03`).
- [x] Dashboard de proveedor desplegado y validado: resumen, navegacion y
  metricas maquetadas de demostracion. Los datos reales se incorporaran por
  modulos sin cambiar el modelo de productos Shopify (`2026-12-03`).
- [x] Al crear o editar una oferta desde `/provider/products`, el proveedor elige explícitamente entre `Producto` y `Servicio`. El valor se persiste en el metafield nativo de Shopify `lcp.offer_type`, sin inferirlo por título, vendor o colección (`2026-12-02`).
- [x] El proveedor puede cargar hasta cinco medios por envío (imágenes o vídeo) al crear o editar una oferta. Se adjuntan como media nativa Shopify al producto propio; la vista muestra galería, miniaturas/indicador de vídeo y estado de procesamiento (`2026-12-02`).
- [ ] Si el tipo es `Servicio`, el formulario debe permitir definir disponibilidad. La disponibilidad debe calcularse a partir de `business_hours` del `provider_profile`, respetando zona horaria, cierres, franjas partidas y tramos que terminan al día siguiente.
- [ ] Definir antes de implementar el contrato de reservas: duración del servicio, antelación mínima, intervalo entre citas, capacidad por franja y comportamiento cuando el proveedor no haya configurado horario. No habilitar reservas automáticas hasta que ese contrato y su UI estén aprobados.

### Incidencia a resolver primero: horario no visible para el owner
- [x] Verificar en producción que el proveedor guardó `business_hours` en su `provider_profile` y que no quedó solo el campo legado `opening_hours`.
- [x] Auditar la lectura de ese metaobject en `Laco Prov Admin > Proveedores` (`/app/providers`): definición del campo, consulta GraphQL, parseo JSON y renderizado legible.
- [x] Corregir el fallo que impedía al owner ver el horario registrado y probarlo con un perfil real, sin modificar horarios de otros proveedores.
- [x] Aclaración de UX: la captura corresponde a `/provider/products`, el portal del proveedor. El horario debe verse y editarse en `/provider`; la verificación para el owner corresponde al panel embebido `/app/providers`.
- [x] Criterio de salida: un horario guardado por el proveedor se conserva tras recargar, aparece legible para el owner y puede utilizarse como fuente de disponibilidad de servicios.
- [x] Eliminar el perfil archivado duplicado del correo de prueba tras crear un respaldo privado y bloquear duplicados por correo en cualquier estado.
