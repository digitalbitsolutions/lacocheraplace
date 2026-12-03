import { createCookie, redirect } from "@remix-run/node";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import db from "../db.server";
import { assertBusinessHours, resolveBusinessHours } from "./business-hours";

type PortalProfile = {
  displayName: string;
  legalName: string;
  catalogVendorName: string;
  contactName: string;
  email: string;
  phone: string;
  whatsapp: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  provinceOrRegion: string;
  country: string;
  googlePlaceId: string;
  latitude: string;
  longitude: string;
  description: string;
  openingHours: string;
  businessHours: string;
  websiteUrl: string;
  logoSourceUrl: string;
};

const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

const providerPortalCookie = createCookie("laco_provider_portal", {
  httpOnly: true,
  path: "/provider",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  secrets: [process.env.PROVIDER_PORTAL_COOKIE_SECRET || process.env.SHOPIFY_API_SECRET || "provider-portal-development-secret"],
  maxAge: SESSION_TTL_MS / 1000,
});

function hashToken(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function appUrl() {
  const value = String(process.env.SHOPIFY_APP_URL || "").trim();
  if (!value) throw new Error("No se configuró la URL del portal de proveedores.");
  return value;
}

function fromAddress() {
  const configured = String(process.env.PROVIDER_PORTAL_FROM_EMAIL || "").trim();
  if (configured) return configured;
  const hostname = new URL(appUrl()).hostname.replace(/^admin\./, "");
  return `no-reply@${hostname}`;
}

export async function createProviderPortalInvite(application: {
  id: string;
  handle: string;
  email: string;
}) {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

  await db.providerPortalInvite.upsert({
    where: { applicationId: application.id },
    create: {
      applicationId: application.id,
      applicationHandle: application.handle,
      email: application.email.trim().toLowerCase(),
      tokenHash,
      expiresAt,
    },
    update: {
      applicationHandle: application.handle,
      email: application.email.trim().toLowerCase(),
      tokenHash,
      expiresAt,
      acceptedAt: null,
    },
  });

  return {
    url: new URL(`/provider/access/${rawToken}`, appUrl()).toString(),
    expiresAt,
  };
}

export async function sendProviderPortalInviteEmail(params: {
  email: string;
  url: string;
  expiresAt: Date;
}) {
  const expires = new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(params.expiresAt);
  const message = [
    `From: La Cochera Place Proveedores <${fromAddress()}>`,
    `To: ${params.email}`,
    "Subject: Activa tu panel de proveedor | La Cochera Place",
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    "Tu solicitud ha sido aprobada.",
    "",
    "Activa tu acceso al panel de proveedor desde este enlace seguro:",
    params.url,
    "",
    `El enlace vence el ${expires}.`,
    "",
    "Este acceso es solo para gestionar tu perfil de proveedor. No habilita compras en la tienda.",
  ].join("\n");

  await new Promise<void>((resolve, reject) => {
    const process = spawn("/usr/sbin/sendmail", ["-t", "-i"]);
    let errorOutput = "";
    process.stderr.on("data", (chunk) => {
      errorOutput += String(chunk);
    });
    process.on("error", reject);
    process.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(errorOutput || "No se pudo enviar la invitación del proveedor."));
    });
    process.stdin.end(message);
  });
}

export async function sendProviderCustomerLoginEmail(params: { email: string }) {
  // A unique, non-secret query parameter avoids any intermediary retaining an
  // old redirect for this public URL. Authentication still begins only at the
  // server, where a new PKCE transaction and cookie are created.
  const login = new URL("/provider/login", appUrl());
  login.searchParams.set("flow", "native-customer-account");
  login.searchParams.set("v", randomBytes(12).toString("base64url"));
  const loginUrl = login.toString();
  const message = [
    `From: La Cochera Place Proveedores <${fromAddress()}>`,
    `To: ${params.email}`,
    "Subject: Accede a tu panel de proveedor | La Cochera Place",
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    "Tu solicitud ha sido aprobada.",
    "",
    "Accede a tu panel con tu cuenta de cliente Shopify desde este enlace:",
    loginUrl,
    "",
    "Shopify te enviará el código de acceso al correo autorizado.",
    "",
    "Este acceso es solo para gestionar tu perfil de proveedor. No habilita compras en la tienda.",
  ].join("\n");

  await new Promise<void>((resolve, reject) => {
    const process = spawn("/usr/sbin/sendmail", ["-t", "-i"]);
    let errorOutput = "";
    process.stderr.on("data", (chunk) => { errorOutput += String(chunk); });
    process.on("error", reject);
    process.on("close", (code) => code === 0 ? resolve() : reject(new Error(errorOutput || "No se pudo enviar el acceso del proveedor.")));
    process.stdin.end(message);
  });
}

export async function beginProviderPortalSession(token: string) {
  const invite = await db.providerPortalInvite.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!invite || invite.acceptedAt || invite.expiresAt.getTime() < Date.now()) return null;

  const sessionToken = randomBytes(32).toString("base64url");
  const sessionCreated = await db.$transaction(async (transaction) => {
    // Only one explicit confirmation may consume an invitation. This also
    // prevents concurrent POSTs from creating more than one session.
    const consumed = await transaction.providerPortalInvite.updateMany({
      where: {
        id: invite.id,
        acceptedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { acceptedAt: new Date() },
    });
    if (consumed.count !== 1) return false;

    await transaction.providerPortalSession.create({
      data: {
        applicationHandle: invite.applicationHandle,
        email: invite.email,
        tokenHash: hashToken(sessionToken),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });
    return true;
  });

  if (!sessionCreated) return null;

  return providerPortalCookie.serialize(sessionToken);
}

export async function isProviderPortalInviteUsable(token: string) {
  const invite = await db.providerPortalInvite.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { acceptedAt: true, expiresAt: true },
  });
  return Boolean(invite && !invite.acceptedAt && invite.expiresAt.getTime() >= Date.now());
}

export async function requireProviderPortalSession(request: Request) {
  const rawToken = await providerPortalCookie.parse(request.headers.get("Cookie"));
  if (!rawToken || typeof rawToken !== "string") {
    throw redirect("/provider/access-required");
  }

  const session = await db.providerPortalSession.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  });
  if (!session || session.expiresAt.getTime() < Date.now()) {
    throw redirect("/provider/access-required", {
      headers: { "Set-Cookie": await providerPortalCookie.destroy() },
    });
  }
  return session;
}

function profileHandle(applicationHandle: string) {
  return `portal-${applicationHandle}`.slice(0, 250);
}

async function findProviderProfileByEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return null;
  const nodes: Array<{ handle: string; fields: Array<{ key: string; value: string | null }> }> = [];
  let after: string | null = null;
  do {
    const data = await providerAdminGraphql<{
      metaobjects: { nodes: Array<{ handle: string; fields: Array<{ key: string; value: string | null }> }>; pageInfo: { hasNextPage: boolean; endCursor: string | null } };
    }>(`#graphql
      query FindProviderProfileByEmail($after: String) {
        metaobjects(type: "provider_profile", first: 100, after: $after) {
          nodes { handle fields { key value } }
          pageInfo { hasNextPage endCursor }
        }
      }`, { after });
    nodes.push(...data.metaobjects.nodes);
    after = data.metaobjects.pageInfo.hasNextPage ? data.metaobjects.pageInfo.endCursor : null;
  } while (after);
  return nodes.find((node) => node.fields.some((field) => field.key === "email" && (field.value || "").trim().toLowerCase() === normalizedEmail)) || null;
}

async function getProviderAdminAccessToken() {
  const shop = String(process.env.SHOPIFY_SHOP || "").trim();
  const clientId = String(
    process.env.SHOPIFY_CLIENT_ID || process.env.SHOPIFY_API_KEY || "",
  ).trim();
  const clientSecret = String(
    process.env.SHOPIFY_CLIENT_SECRET || process.env.SHOPIFY_API_SECRET || "",
  ).trim();
  if (!shop || !clientId || !clientSecret) return null;

  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });
  const rawPayload = await response.text();
  let payload: {
    access_token?: string;
    error_description?: string;
    error?: string;
  } = {};
  try {
    payload = JSON.parse(rawPayload) as typeof payload;
  } catch {
    // Keep the response body out of the error: it can contain provider markup.
  }
  if (!response.ok || !payload.access_token) {
    throw new Error(
      payload.error_description ||
        payload.error ||
        `Shopify no pudo autorizar el portal de proveedores (HTTP ${response.status}).`,
    );
  }
  return payload.access_token;
}

export async function providerAdminGraphql<T>(query: string, variables?: Record<string, unknown>) {
  const shop = String(process.env.SHOPIFY_SHOP || "").trim();
  if (!shop) throw new Error("No se configuró la tienda del portal.");
  const session = await db.session.findFirst({
    where: { shop, isOnline: false },
    orderBy: { id: "desc" },
  });
  const accessToken = session?.accessToken || await getProviderAdminAccessToken();
  if (!accessToken) throw new Error("No se pudo autorizar el portal de proveedores.");

  const response = await fetch(`https://${shop}/admin/api/2025-01/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });
  const payload = (await response.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (payload.errors?.length) throw new Error(payload.errors.map((error) => error.message).join(", "));
  if (!payload.data) throw new Error("Shopify no devolvió datos para el perfil.");
  return payload.data;
}

async function ensureBusinessHoursField() {
  const definitions = await providerAdminGraphql<{
    metaobjectDefinitions: { nodes: Array<{ id: string; type: string; fieldDefinitions: Array<{ key: string }> }> };
  }>(`#graphql
    query ProviderProfileDefinitionForBusinessHours {
      metaobjectDefinitions(first: 250) { nodes { id type fieldDefinitions { key } } }
    }`);
  const definition = definitions.metaobjectDefinitions.nodes.find((item) => item.type === "provider_profile");
  if (!definition || definition.fieldDefinitions.some((field) => field.key === "business_hours")) return;
  const result = await providerAdminGraphql<{
    metaobjectDefinitionUpdate: { userErrors: Array<{ message: string }> };
  }>(`#graphql
    mutation AddProviderBusinessHoursField($id: ID!, $definition: MetaobjectDefinitionUpdateInput!) {
      metaobjectDefinitionUpdate(id: $id, definition: $definition) { userErrors { message } }
    }`, {
    id: definition.id,
    definition: { fieldDefinitions: [{ create: { key: "business_hours", name: "Business hours", type: "json" } }] },
  });
  if (result.metaobjectDefinitionUpdate.userErrors.length) {
    throw new Error(result.metaobjectDefinitionUpdate.userErrors.map((error) => error.message).join(", "));
  }
}

export type ProviderCatalogProduct = {
  id: string;
  title: string;
  handle: string;
  status: string;
  descriptionHtml: string;
  featuredImageUrl: string | null;
  offerType: "product" | "service";
  media: Array<{ type: string; status: string; previewUrl: string | null }>;
  variants: Array<{ id: string; title: string; sku: string; price: string }>;
};

function providerApplicationHandle(applicationHandle: string) {
  return { type: "provider_application_request", handle: applicationHandle };
}

export async function getProviderCatalogVendor(applicationHandle: string) {
  const data = await providerAdminGraphql<{
    metaobjectByHandle: { fields: Array<{ key: string; value: string | null }> } | null;
  }>(
    `#graphql
      query ProviderCatalogOwner($handle: MetaobjectHandleInput!) {
        metaobjectByHandle(handle: $handle) { fields { key value } }
      }`,
    { handle: providerApplicationHandle(applicationHandle) },
  );
  const vendor = data.metaobjectByHandle?.fields.find((field) => field.key === "catalog_vendor_name")?.value?.trim();
  if (!vendor) throw new Error("Tu perfil no tiene un nombre de catálogo asignado. Contacta con La Cochera Place.");
  return vendor;
}

function productFromNode(node: {
  id: string; title: string; handle: string; vendor: string; status: string; descriptionHtml: string;
  featuredImage: { url: string } | null; metafield: { value: string | null } | null;
  variants: { nodes: Array<{ id: string; title: string; sku: string | null; price: string }> }; media: { nodes: Array<{ mediaContentType: string; status: string; preview: { image: { url: string } | null } | null }> };
}): ProviderCatalogProduct {
  return {
    id: node.id, title: node.title, handle: node.handle, status: node.status,
    descriptionHtml: node.descriptionHtml, featuredImageUrl: node.featuredImage?.url || null,
    offerType: node.metafield?.value === "service" ? "service" : "product",
    media: node.media.nodes.map((media) => ({ type: media.mediaContentType, status: media.status, previewUrl: media.preview?.image?.url || null })),
    variants: node.variants.nodes.map((variant) => ({ ...variant, sku: variant.sku || "" })),
  };
}

function vendorSearchQuery(vendor: string) {
  return `vendor:${JSON.stringify(vendor)}`;
}

export async function listProviderCatalogProducts(applicationHandle: string) {
  const vendor = await getProviderCatalogVendor(applicationHandle);
  const data = await providerAdminGraphql<{
    products: { nodes: Array<Parameters<typeof productFromNode>[0]> };
  }>(
    `#graphql
      query ProviderCatalogProducts($query: String!) {
        products(first: 100, query: $query, sortKey: TITLE) {
          nodes {
            id title handle vendor status descriptionHtml
            featuredImage { url } metafield(namespace: "lcp", key: "offer_type") { value }
            variants(first: 20) { nodes { id title sku price } } media(first: 10) { nodes { mediaContentType status preview { image { url } } } }
          }
        }
      }`,
    { query: vendorSearchQuery(vendor) },
  );
  // Shopify search is intentionally treated only as an optimisation. The exact
  // comparison below is the authorization boundary for the provider catalog.
  return data.products.nodes.filter((product) => product.vendor === vendor).map(productFromNode);
}

async function requireProviderCatalogProduct(applicationHandle: string, productId: string) {
  const vendor = await getProviderCatalogVendor(applicationHandle);
  const data = await providerAdminGraphql<{
    product: Parameters<typeof productFromNode>[0] | null;
  }>(
    `#graphql
      query ProviderCatalogProduct($id: ID!) {
        product(id: $id) {
          id title handle vendor status descriptionHtml
          featuredImage { url } metafield(namespace: "lcp", key: "offer_type") { value }
          variants(first: 20) { nodes { id title sku price } } media(first: 10) { nodes { mediaContentType status preview { image { url } } } }
        }
      }`,
    { id: productId },
  );
  if (!data.product || data.product.vendor !== vendor) {
    throw new Error("No tienes permiso para gestionar este producto.");
  }
  return productFromNode(data.product);
}

export async function createProviderCatalogProduct(applicationHandle: string, input: {
  title: string; descriptionHtml: string; price: string; offerType: "product" | "service"; media: File[];
}) {
  const vendor = await getProviderCatalogVendor(applicationHandle);
  const title = input.title.trim();
  if (!title) throw new Error("El título del producto es obligatorio.");
  if (!/^\d+(\.\d{1,2})?$/.test(input.price) || Number(input.price) < 0) {
    throw new Error("Introduce un precio válido con hasta dos decimales.");
  }
  const created = await providerAdminGraphql<{
    productCreate: { product: { id: string; variants: { nodes: Array<{ id: string }> } } | null; userErrors: Array<{ message: string }> };
  }>(
    `#graphql
      mutation CreateProviderProduct($product: ProductCreateInput!) {
        productCreate(product: $product) { product { id variants(first: 1) { nodes { id } } } userErrors { message } }
      }`,
    { product: { title, descriptionHtml: input.descriptionHtml, vendor, status: "DRAFT", metafields: [{ namespace: "lcp", key: "offer_type", type: "single_line_text_field", value: input.offerType }] } },
  );
  if (created.productCreate.userErrors.length || !created.productCreate.product) {
    throw new Error(created.productCreate.userErrors.map((error) => error.message).join(", ") || "No se pudo crear el producto.");
  }
  const variantId = created.productCreate.product.variants.nodes[0]?.id;
  if (variantId) {
    const priced = await providerAdminGraphql<{
      productVariantsBulkUpdate: { userErrors: Array<{ message: string }> };
    }>(
      `#graphql
        mutation PriceProviderProduct($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
          productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { message } }
        }`,
      { productId: created.productCreate.product.id, variants: [{ id: variantId, price: input.price }] },
    );
    if (priced.productVariantsBulkUpdate.userErrors.length) {
      throw new Error(priced.productVariantsBulkUpdate.userErrors.map((error) => error.message).join(", "));
    }
  }
  if (input.media.length) await attachProviderCatalogMedia(applicationHandle, created.productCreate.product.id, input.media);
}

export async function updateProviderCatalogProduct(applicationHandle: string, input: {
  id: string; title: string; descriptionHtml: string; status: "DRAFT" | "ACTIVE" | "ARCHIVED"; price: string; offerType: "product" | "service"; media: File[];
}) {
  const product = await requireProviderCatalogProduct(applicationHandle, input.id);
  const title = input.title.trim();
  if (!title) throw new Error("El título del producto es obligatorio.");
  if (!/^\d+(\.\d{1,2})?$/.test(input.price) || Number(input.price) < 0) {
    throw new Error("Introduce un precio válido con hasta dos decimales.");
  }
  const updated = await providerAdminGraphql<{
    productUpdate: { userErrors: Array<{ message: string }> };
  }>(
    `#graphql
      mutation UpdateProviderProduct($product: ProductUpdateInput!) {
        productUpdate(product: $product) { userErrors { message } }
      }`,
    { product: { id: product.id, title, descriptionHtml: input.descriptionHtml, status: input.status, metafields: [{ namespace: "lcp", key: "offer_type", type: "single_line_text_field", value: input.offerType }] } },
  );
  if (updated.productUpdate.userErrors.length) throw new Error(updated.productUpdate.userErrors.map((error) => error.message).join(", "));
  const variantId = product.variants[0]?.id;
  if (variantId) {
    const priced = await providerAdminGraphql<{
      productVariantsBulkUpdate: { userErrors: Array<{ message: string }> };
    }>(
      `#graphql
        mutation UpdateProviderProductPrice($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
          productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { message } }
        }`,
      { productId: product.id, variants: [{ id: variantId, price: input.price }] },
    );
    if (priced.productVariantsBulkUpdate.userErrors.length) throw new Error(priced.productVariantsBulkUpdate.userErrors.map((error) => error.message).join(", "));
  }
  if (input.media.length) await attachProviderCatalogMedia(applicationHandle, product.id, input.media);
}

export async function deleteProviderCatalogProduct(applicationHandle: string, productId: string) {
  const product = await requireProviderCatalogProduct(applicationHandle, productId);
  const result = await providerAdminGraphql<{
    productDelete: { deletedProductId: string | null; userErrors: Array<{ message: string }> };
  }>(
    `#graphql
      mutation DeleteProviderCatalogProduct($input: ProductDeleteInput!) {
        productDelete(input: $input) { deletedProductId userErrors { message } }
      }`,
    { input: { id: product.id } },
  );
  if (result.productDelete.userErrors.length || !result.productDelete.deletedProductId) {
    throw new Error(result.productDelete.userErrors.map((error) => error.message).join(", ") || "Shopify no pudo eliminar el producto.");
  }
}

async function attachProviderCatalogMedia(applicationHandle: string, productId: string, files: File[]) {
  await requireProviderCatalogProduct(applicationHandle, productId);
  if (!files.length || files.length > 5) throw new Error("Puedes adjuntar entre 1 y 5 archivos multimedia.");
  for (const file of files) { const isImage = file.type.startsWith("image/"); const isVideo = file.type.startsWith("video/"); const maxBytes = isVideo ? 1024 * 1024 * 1024 : 20 * 1024 * 1024; if ((!isImage && !isVideo) || file.size < 1 || file.size > maxBytes) throw new Error("Usa imágenes de hasta 20 MB o vídeos de hasta 1 GB compatibles con Shopify."); }
  const staged = await providerAdminGraphql<{ stagedUploadsCreate: { stagedTargets: Array<{ url: string; resourceUrl: string; parameters: Array<{ name: string; value: string }> }>; userErrors: Array<{ message: string }> } }>(`#graphql
    mutation StageProviderProductMedia($input: [StagedUploadInput!]!) { stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { message } } }`, { input: files.map((file) => ({ resource: file.type.startsWith("video/") ? "VIDEO" : "IMAGE", filename: file.name || "product-media", mimeType: file.type, fileSize: String(file.size), httpMethod: "POST" })) });
  if (staged.stagedUploadsCreate.userErrors.length) throw new Error(staged.stagedUploadsCreate.userErrors.map((error) => error.message).join(", "));
  if (staged.stagedUploadsCreate.stagedTargets.length !== files.length) throw new Error("Shopify no pudo preparar todos los archivos.");
  for (const [index, target] of staged.stagedUploadsCreate.stagedTargets.entries()) { const file = files[index]; const body = new FormData(); target.parameters.forEach(({ name, value }) => body.append(name, value)); body.append("file", file, file.name || "product-media"); if (!(await fetch(target.url, { method: "POST", body })).ok) throw new Error("No se pudo subir un archivo a Shopify."); }
  const media = await providerAdminGraphql<{ productCreateMedia: { mediaUserErrors: Array<{ message: string }> } }>(`#graphql
    mutation AddProviderProductMedia($productId: ID!, $media: [CreateMediaInput!]!) { productCreateMedia(productId: $productId, media: $media) { mediaUserErrors { message } } }`, { productId, media: staged.stagedUploadsCreate.stagedTargets.map((target, index) => ({ originalSource: target.resourceUrl, mediaContentType: files[index].type.startsWith("video/") ? "VIDEO" : "IMAGE" })) });
  if (media.productCreateMedia.mediaUserErrors.length) throw new Error(media.productCreateMedia.mediaUserErrors.map((error) => error.message).join(", "));
}

function fieldsToProfile(fields: Array<{ key: string; value: string | null }>, email: string): PortalProfile {
  const values = new Map(fields.map((field) => [field.key, field.value || ""]));
  const value = (key: string) => values.get(key) || "";
  const openingHours = value("opening_hours");
  const businessHours = value("business_hours");
  const resolvedBusinessHours = resolveBusinessHours(businessHours, openingHours);
  return {
    displayName: value("display_name"), legalName: value("legal_name"),
    catalogVendorName: value("catalog_vendor_name"), contactName: value("contact_name"),
    email: value("email") || email, phone: value("phone"), whatsapp: value("whatsapp"),
    addressLine1: value("address_line_1"), addressLine2: value("address_line_2"),
    city: value("city"), postalCode: value("postal_code"), provinceOrRegion: value("province_or_region"),
    country: value("country"), googlePlaceId: value("google_place_id"), latitude: value("latitude"), longitude: value("longitude"),
    description: value("description"), openingHours, businessHours: resolvedBusinessHours ? JSON.stringify(resolvedBusinessHours) : businessHours,
    websiteUrl: value("website_url"), logoSourceUrl: value("logo_source_url"),
  };
}

export async function getProviderPortalProfile(applicationHandle: string, email: string) {
  const data = await providerAdminGraphql<{
    metaobjectByHandle: { fields: Array<{ key: string; value: string | null }> } | null;
  }>(
    `#graphql
      query PortalProviderProfile($handle: MetaobjectHandleInput!) {
        metaobjectByHandle(handle: $handle) { fields { key value } }
      }`,
    { handle: { type: "provider_profile", handle: profileHandle(applicationHandle) } },
  );
  return data.metaobjectByHandle
    ? fieldsToProfile(data.metaobjectByHandle.fields, email)
    : fieldsToProfile([], email);
}

export async function saveProviderPortalProfile(
  applicationHandle: string,
  email: string,
  profile: PortalProfile,
) {
  if (profile.businessHours.trim()) {
    assertBusinessHours(profile.businessHours);
    await ensureBusinessHoursField();
  }
  const required = [
    ["Nombre comercial", profile.displayName],
    ["Dirección", profile.addressLine1],
    ["Ciudad", profile.city],
    ["País", profile.country],
  ];
  const missing = required.find(([, value]) => !value.trim());
  if (missing) throw new Error(`${missing[0]} es obligatorio.`);
  if (!profile.provinceOrRegion.trim() || !profile.googlePlaceId.trim()) {
    throw new Error("Selecciona una direccion completa de Google Maps.");
  }
  if (profile.country.trim().toLocaleLowerCase("es") !== "per\u00fa") {
    throw new Error("La direccion debe estar ubicada en Peru.");
  }
  if (!Number.isFinite(Number(profile.latitude)) || !Number.isFinite(Number(profile.longitude))) {
    throw new Error("Selecciona una direccion valida de Google Maps.");
  }

  const handle = profileHandle(applicationHandle);
  const profileForEmail = await findProviderProfileByEmail(email);
  if (profileForEmail && profileForEmail.handle !== handle) {
    throw new Error("Ya existe otro perfil de proveedor para este correo, incluso si está archivado.");
  }
  const fields = [
    ["provider_slug", handle], ["display_name", profile.displayName],
    ["legal_name", profile.legalName], ["catalog_vendor_name", profile.catalogVendorName],
    ["contact_name", profile.contactName], ["email", email], ["phone", profile.phone],
    ["whatsapp", profile.whatsapp], ["address_line_1", profile.addressLine1],
    ["address_line_2", profile.addressLine2], ["city", profile.city],
    ["postal_code", profile.postalCode], ["province_or_region", profile.provinceOrRegion],
    ["country", profile.country], ["google_place_id", profile.googlePlaceId],
    ["latitude", profile.latitude], ["longitude", profile.longitude], ["description", profile.description],
    ["opening_hours", profile.openingHours], ["business_hours", profile.businessHours], ["website_url", profile.websiteUrl],
    ["logo_source_url", profile.logoSourceUrl], ["status", "approved"],
    ["source_submission_id", applicationHandle],
  ].filter(([, value]) => value.trim()).map(([key, value]) => ({ key, value }));

  const existing = await providerAdminGraphql<{
    metaobjectByHandle: { id: string } | null;
  }>(
    `#graphql
      query ExistingPortalProviderProfile($handle: MetaobjectHandleInput!) {
        metaobjectByHandle(handle: $handle) { id }
      }`,
    { handle: { type: "provider_profile", handle } },
  );

  if (existing.metaobjectByHandle) {
    const result = await providerAdminGraphql<{
      metaobjectUpdate: { userErrors: Array<{ message: string }> };
    }>(
      `#graphql
        mutation UpdatePortalProviderProfile($id: ID!, $metaobject: MetaobjectUpdateInput!) {
          metaobjectUpdate(id: $id, metaobject: $metaobject) { userErrors { message } }
        }`,
      { id: existing.metaobjectByHandle.id, metaobject: { fields } },
    );
    if (result.metaobjectUpdate.userErrors.length) throw new Error(result.metaobjectUpdate.userErrors.map((error) => error.message).join(", "));
  } else {
    const result = await providerAdminGraphql<{
      metaobjectCreate: { userErrors: Array<{ message: string }> };
    }>(
      `#graphql
        mutation CreatePortalProviderProfile($metaobject: MetaobjectCreateInput!) {
          metaobjectCreate(metaobject: $metaobject) { userErrors { message } }
        }`,
      { metaobject: { type: "provider_profile", handle, fields } },
    );
    if (result.metaobjectCreate.userErrors.length) throw new Error(result.metaobjectCreate.userErrors.map((error) => error.message).join(", "));
  }
}

export async function uploadProviderPortalLogo(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("El logo debe ser una imagen.");
  if (file.size < 1 || file.size > 5 * 1024 * 1024) throw new Error("El logo debe pesar como maximo 5 MB.");

  const staged = await providerAdminGraphql<{
    stagedUploadsCreate: { stagedTargets: Array<{ url: string; resourceUrl: string; parameters: Array<{ name: string; value: string }> }>; userErrors: Array<{ message: string }> };
  }>(
    `#graphql
      mutation StageProviderLogo($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets { url resourceUrl parameters { name value } }
          userErrors { message }
        }
      }`,
    { input: [{ resource: "IMAGE", filename: file.name || "logo", mimeType: file.type, httpMethod: "POST" }] },
  );
  if (staged.stagedUploadsCreate.userErrors.length) throw new Error(staged.stagedUploadsCreate.userErrors.map((error) => error.message).join(", "));
  const target = staged.stagedUploadsCreate.stagedTargets[0];
  if (!target) throw new Error("No se pudo preparar la carga del logo.");

  const body = new FormData();
  target.parameters.forEach(({ name, value }) => body.append(name, value));
  body.append("file", file, file.name || "logo");
  const uploaded = await fetch(target.url, { method: "POST", body });
  if (!uploaded.ok) throw new Error("No se pudo subir el logo a Shopify.");

  const created = await providerAdminGraphql<{
    fileCreate: { files: Array<{ id: string; image?: { url?: string | null } | null }>; userErrors: Array<{ message: string }> };
  }>(
    `#graphql
      mutation CreateProviderLogo($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files { id ... on MediaImage { image { url } } }
          userErrors { message }
        }
      }`,
    { files: [{ contentType: "IMAGE", originalSource: target.resourceUrl }] },
  );
  if (created.fileCreate.userErrors.length) throw new Error(created.fileCreate.userErrors.map((error) => error.message).join(", "));
  const createdFile = created.fileCreate.files[0];
  if (!createdFile) throw new Error("Shopify no devolvio el archivo del logo.");
  if (createdFile.image?.url) return createdFile.image.url;

  // Shopify processes a MediaImage asynchronously. Wait briefly for the final
  // CDN URL so a successful upload is also persisted in the provider profile.
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const file = await providerAdminGraphql<{
      node: { image?: { url?: string | null } | null } | null;
    }>(
      `#graphql
        query ProviderLogoStatus($id: ID!) {
          node(id: $id) { ... on MediaImage { image { url } } }
        }`,
      { id: createdFile.id },
    );
    if (file.node?.image?.url) return file.node.image.url;
  }
  throw new Error("Shopify sigue procesando el logo. Espera unos segundos y vuelve a guardar el perfil.");
}
