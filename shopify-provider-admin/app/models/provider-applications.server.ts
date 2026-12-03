import db from "../db.server";

type GraphqlAdmin = {
  graphql: (
    query: string,
    options?: {
      variables?: Record<string, unknown>;
    },
  ) => Promise<Response>;
};

export const PROVIDER_APPLICATION_REQUEST_TYPE =
  "provider_application_request";
export const PROVIDER_PROFILE_TYPE = "provider_profile";
export const REQUEST_STATUSES = [
  "pending",
  "approved",
  "declined",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface ProviderApplicationSubmission {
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
  accountHolder: string;
  taxId: string;
  iban: string;
  bankName: string;
  bankCountry: string;
  serviceCategories: string[];
  description: string;
  openingHours: string;
  websiteUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  logoSourceUrl: string;
  gallerySourceUrls: string;
  consentAccepted: boolean;
}

export interface ProviderApplicationRecord {
  id: string;
  handle: string;
  displayName: string;
  submissionId: string;
  status: RequestStatus;
  providerSlug: string;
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
  accountHolder: string;
  taxId: string;
  iban: string;
  bankName: string;
  bankCountry: string;
  serviceCategories: string[];
  description: string;
  openingHours: string;
  websiteUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  logoSourceUrl: string;
  gallerySourceUrls: string;
  declineReason: string;
  submittedAt: string;
  reviewedAt: string;
  reviewedByEmail: string;
  providerProfileHandle: string;
  providerProfileId: string;
  inviteStatus: string;
  inviteSentAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderProfileRecord {
  id: string;
  handle: string;
  displayName: string;
  providerSlug: string;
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
  latitude: string;
  longitude: string;
  serviceCategories: string[];
  description: string;
  openingHours: string;
  websiteUrl: string;
  businessHours: string;
  status: string;
}

type MetaobjectNode = {
  id: string;
  handle: string;
  displayName?: string;
  fields: Array<{
    key: string;
    value: string | null;
    type?: string;
  }>;
};

type MetaobjectFieldDefinitionInput = {
  key: string;
  name: string;
  type: string;
  required?: boolean;
};

const REQUEST_FIELD_DEFINITIONS: MetaobjectFieldDefinitionInput[] = [
  { key: "submission_id", name: "Submission ID", type: "single_line_text_field", required: true },
  { key: "status", name: "Status", type: "single_line_text_field", required: true },
  { key: "provider_slug", name: "Provider slug", type: "single_line_text_field", required: true },
  { key: "display_name", name: "Display name", type: "single_line_text_field", required: true },
  { key: "legal_name", name: "Legal name", type: "single_line_text_field", required: true },
  { key: "catalog_vendor_name", name: "Catalog vendor name", type: "single_line_text_field", required: true },
  { key: "contact_name", name: "Contact name", type: "single_line_text_field", required: true },
  { key: "email", name: "Email", type: "single_line_text_field", required: true },
  { key: "phone", name: "Phone", type: "single_line_text_field", required: true },
  { key: "whatsapp", name: "WhatsApp", type: "single_line_text_field", required: true },
  { key: "address_line_1", name: "Address line 1", type: "single_line_text_field", required: true },
  { key: "address_line_2", name: "Address line 2", type: "single_line_text_field", required: true },
  { key: "city", name: "City", type: "single_line_text_field", required: true },
  { key: "postal_code", name: "Postal code", type: "single_line_text_field", required: true },
  { key: "province_or_region", name: "Province or region", type: "single_line_text_field", required: true },
  { key: "country", name: "Country", type: "single_line_text_field", required: true },
  { key: "google_place_id", name: "Google Place ID", type: "single_line_text_field" },
  { key: "latitude", name: "Latitude", type: "number_decimal" },
  { key: "longitude", name: "Longitude", type: "number_decimal" },
  { key: "account_holder", name: "Account holder", type: "single_line_text_field", required: true },
  { key: "tax_id", name: "Tax ID", type: "single_line_text_field", required: true },
  // Keep the legacy key for compatibility with existing metaobjects. In Peru this
  // field stores a CCI or domestic bank account number, never an IBAN contract.
  { key: "iban", name: "CCI or bank account", type: "single_line_text_field", required: true },
  { key: "bank_name", name: "Bank name", type: "single_line_text_field", required: true },
  { key: "bank_country", name: "Bank country", type: "single_line_text_field", required: true },
  { key: "service_categories", name: "Service categories", type: "list.single_line_text_field", required: true },
  { key: "description", name: "Description", type: "multi_line_text_field", required: true },
  { key: "opening_hours", name: "Opening hours", type: "multi_line_text_field", required: true },
  { key: "website_url", name: "Website URL", type: "url" },
  { key: "instagram_url", name: "Instagram URL", type: "url" },
  { key: "facebook_url", name: "Facebook URL", type: "url" },
  { key: "tiktok_url", name: "TikTok URL", type: "url" },
  { key: "youtube_url", name: "YouTube URL", type: "url" },
  { key: "logo_source_url", name: "Logo source URL", type: "url" },
  { key: "gallery_source_urls", name: "Gallery source URLs", type: "multi_line_text_field" },
  { key: "decline_reason", name: "Decline reason", type: "multi_line_text_field" },
  { key: "submitted_at", name: "Submitted at", type: "date_time", required: true },
  { key: "reviewed_at", name: "Reviewed at", type: "date_time" },
  { key: "reviewed_by_email", name: "Reviewed by email", type: "single_line_text_field" },
  { key: "provider_profile_handle", name: "Provider profile handle", type: "single_line_text_field" },
  { key: "provider_profile_id", name: "Provider profile ID", type: "single_line_text_field" },
];

const PROVIDER_PROFILE_FIELD_DEFINITIONS: MetaobjectFieldDefinitionInput[] = [
  { key: "provider_slug", name: "Provider slug", type: "single_line_text_field", required: true },
  { key: "display_name", name: "Display name", type: "single_line_text_field", required: true },
  { key: "legal_name", name: "Legal name", type: "single_line_text_field" },
  { key: "catalog_vendor_name", name: "Catalog vendor name", type: "single_line_text_field" },
  { key: "contact_name", name: "Contact name", type: "single_line_text_field", required: true },
  { key: "email", name: "Email", type: "single_line_text_field", required: true },
  { key: "phone", name: "Phone", type: "single_line_text_field" },
  { key: "whatsapp", name: "WhatsApp", type: "single_line_text_field" },
  { key: "address_line_1", name: "Address line 1", type: "single_line_text_field", required: true },
  { key: "address_line_2", name: "Address line 2", type: "single_line_text_field" },
  { key: "city", name: "City", type: "single_line_text_field", required: true },
  { key: "postal_code", name: "Postal code", type: "single_line_text_field", required: true },
  { key: "province_or_region", name: "Province or region", type: "single_line_text_field" },
  { key: "country", name: "Country", type: "single_line_text_field", required: true },
  { key: "latitude", name: "Latitude", type: "number_decimal" },
  { key: "longitude", name: "Longitude", type: "number_decimal" },
  { key: "google_place_id", name: "Google Place ID", type: "single_line_text_field" },
  { key: "service_categories", name: "Service categories", type: "list.single_line_text_field" },
  { key: "description", name: "Description", type: "multi_line_text_field" },
  { key: "opening_hours", name: "Opening hours", type: "multi_line_text_field" },
  { key: "business_hours", name: "Business hours", type: "json" },
  { key: "logo_source_url", name: "Logo source URL", type: "url" },
  { key: "gallery_source_urls", name: "Gallery source URLs", type: "multi_line_text_field" },
  { key: "website_url", name: "Website URL", type: "url" },
  { key: "instagram_url", name: "Instagram URL", type: "url" },
  { key: "facebook_url", name: "Facebook URL", type: "url" },
  { key: "tiktok_url", name: "TikTok URL", type: "url" },
  { key: "youtube_url", name: "YouTube URL", type: "url" },
  { key: "status", name: "Status", type: "single_line_text_field", required: true },
  { key: "source_submission_id", name: "Source submission ID", type: "single_line_text_field", required: true },
];

function slugify(value: string) {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildSubmissionId() {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  const random = Math.random().toString(36).slice(2, 8);
  return `provider-${stamp}-${random}`;
}

function parseListValue(value: string | null | undefined) {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item).trim())
        .filter(Boolean);
    }
  } catch {
    return value
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function fieldMapFromNode(node: MetaobjectNode) {
  return new Map(
    (node.fields || []).map((field) => [field.key, field.value ?? ""]),
  );
}

function fieldValue(
  fieldMap: Map<string, string>,
  key: string,
  fallback = "",
) {
  return fieldMap.get(key) ?? fallback;
}

function parseProviderProfileNode(node: MetaobjectNode): ProviderProfileRecord {
  const fields = fieldMapFromNode(node);

  return {
    id: node.id,
    handle: node.handle,
    displayName: fieldValue(fields, "display_name", node.displayName || ""),
    providerSlug: fieldValue(fields, "provider_slug", node.handle),
    catalogVendorName: fieldValue(fields, "catalog_vendor_name"),
    contactName: fieldValue(fields, "contact_name"),
    email: fieldValue(fields, "email"),
    phone: fieldValue(fields, "phone"),
    whatsapp: fieldValue(fields, "whatsapp"),
    addressLine1: fieldValue(fields, "address_line_1"),
    addressLine2: fieldValue(fields, "address_line_2"),
    city: fieldValue(fields, "city"),
    postalCode: fieldValue(fields, "postal_code"),
    provinceOrRegion: fieldValue(fields, "province_or_region"),
    country: fieldValue(fields, "country"),
    latitude: fieldValue(fields, "latitude"),
    longitude: fieldValue(fields, "longitude"),
    serviceCategories: parseListValue(fieldValue(fields, "service_categories")),
    description: fieldValue(fields, "description"),
    openingHours: fieldValue(fields, "opening_hours"),
    websiteUrl: fieldValue(fields, "website_url"),
    businessHours: fieldValue(fields, "business_hours"),
    status: fieldValue(fields, "status"),
  };
}

function parseApplicationNode(node: MetaobjectNode): ProviderApplicationRecord {
  const fields = fieldMapFromNode(node);

  return {
    id: node.id,
    handle: node.handle,
    displayName: fieldValue(fields, "display_name", node.displayName || ""),
    submissionId: fieldValue(fields, "submission_id", node.handle),
    status: (fieldValue(fields, "status", "pending") as RequestStatus) || "pending",
    providerSlug: fieldValue(fields, "provider_slug"),
    legalName: fieldValue(fields, "legal_name"),
    catalogVendorName: fieldValue(fields, "catalog_vendor_name"),
    contactName: fieldValue(fields, "contact_name"),
    email: fieldValue(fields, "email"),
    phone: fieldValue(fields, "phone"),
    whatsapp: fieldValue(fields, "whatsapp"),
    addressLine1: fieldValue(fields, "address_line_1"),
    addressLine2: fieldValue(fields, "address_line_2"),
    city: fieldValue(fields, "city"),
    postalCode: fieldValue(fields, "postal_code"),
    provinceOrRegion: fieldValue(fields, "province_or_region"),
    country: fieldValue(fields, "country"),
    googlePlaceId: fieldValue(fields, "google_place_id"),
    latitude: fieldValue(fields, "latitude"),
    longitude: fieldValue(fields, "longitude"),
    accountHolder: fieldValue(fields, "account_holder"),
    taxId: fieldValue(fields, "tax_id"),
    iban: fieldValue(fields, "iban"),
    bankName: fieldValue(fields, "bank_name"),
    bankCountry: fieldValue(fields, "bank_country"),
    serviceCategories: parseListValue(fieldValue(fields, "service_categories")),
    description: fieldValue(fields, "description"),
    openingHours: fieldValue(fields, "opening_hours"),
    websiteUrl: fieldValue(fields, "website_url"),
    instagramUrl: fieldValue(fields, "instagram_url"),
    facebookUrl: fieldValue(fields, "facebook_url"),
    tiktokUrl: fieldValue(fields, "tiktok_url"),
    youtubeUrl: fieldValue(fields, "youtube_url"),
    logoSourceUrl: fieldValue(fields, "logo_source_url"),
    gallerySourceUrls: fieldValue(fields, "gallery_source_urls"),
    declineReason: fieldValue(fields, "decline_reason"),
    submittedAt: fieldValue(fields, "submitted_at"),
    reviewedAt: fieldValue(fields, "reviewed_at"),
    reviewedByEmail: fieldValue(fields, "reviewed_by_email"),
    providerProfileHandle: fieldValue(fields, "provider_profile_handle"),
    providerProfileId: fieldValue(fields, "provider_profile_id"),
    inviteStatus: fieldValue(fields, "invite_status"),
    inviteSentAt: fieldValue(fields, "invite_sent_at"),
    createdAt: "",
    updatedAt: "",
  };
}

async function shopifyGraphql<T>(
  admin: GraphqlAdmin,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const response = await admin.graphql(query, { variables });
  const payload = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join(", "));
  }

  if (!payload.data) {
    throw new Error("Shopify no devolvio datos para la operacion solicitada.");
  }

  return payload.data;
}

function assertUserErrors(
  userErrors: Array<{ message: string }> | undefined,
  fallbackMessage: string,
) {
  if (!userErrors?.length) return;
  throw new Error(
    userErrors.map((error) => error.message).join(", ") || fallbackMessage,
  );
}

async function ensureDefinition(
  admin: GraphqlAdmin,
  type: string,
  name: string,
  fieldDefinitions: MetaobjectFieldDefinitionInput[],
) {
  const existingData = await shopifyGraphql<{
    metaobjectDefinitions: {
      nodes: Array<{ id: string; type: string; fieldDefinitions: Array<{ key: string }> }>;
    };
  }>(
    admin,
    `#graphql
      query ProviderMetaobjectDefinitions {
        metaobjectDefinitions(first: 100) {
          nodes {
            id
            type
            fieldDefinitions {
              key
            }
          }
        }
      }`,
  );

  const existing = existingData.metaobjectDefinitions.nodes.find(
    (definition) => definition.type === type,
  );
  if (existing) {
    const existingKeys = new Set(existing.fieldDefinitions.map((field) => field.key));
    const missingFields = fieldDefinitions.filter((field) => !existingKeys.has(field.key));

    if (missingFields.length) {
      const updateData = await shopifyGraphql<{
        metaobjectDefinitionUpdate: {
          userErrors: Array<{ message: string }>;
        };
      }>(
        admin,
        `#graphql
          mutation AddProviderMetaobjectFields($id: ID!, $definition: MetaobjectDefinitionUpdateInput!) {
            metaobjectDefinitionUpdate(id: $id, definition: $definition) {
              userErrors {
                message
              }
            }
          }`,
        {
          id: existing.id,
          definition: {
            fieldDefinitions: missingFields.map((field) => ({ create: field })),
          },
        },
      );

      assertUserErrors(
        updateData.metaobjectDefinitionUpdate.userErrors,
        `No se pudieron actualizar los campos de ${type}.`,
      );
    }

    return existing.id;
  }

  const createData = await shopifyGraphql<{
    metaobjectDefinitionCreate: {
      metaobjectDefinition: { id: string; type: string } | null;
      userErrors: Array<{ message: string }>;
    };
  }>(
    admin,
    `#graphql
      mutation CreateProviderMetaobjectDefinition($definition: MetaobjectDefinitionCreateInput!) {
        metaobjectDefinitionCreate(definition: $definition) {
          metaobjectDefinition {
            id
            type
          }
          userErrors {
            message
          }
        }
      }`,
    {
      definition: {
        name,
        type,
        displayNameKey: "display_name",
        fieldDefinitions,
      },
    },
  );

  assertUserErrors(
    createData.metaobjectDefinitionCreate.userErrors,
    `No se pudo crear la definicion ${type}.`,
  );

  return createData.metaobjectDefinitionCreate.metaobjectDefinition?.id;
}

export async function ensureProviderApplicationRequestDefinition(
  admin: GraphqlAdmin,
) {
  return ensureDefinition(
    admin,
    PROVIDER_APPLICATION_REQUEST_TYPE,
    "Provider Application Request",
    REQUEST_FIELD_DEFINITIONS,
  );
}

export async function ensureProviderProfileDefinition(admin: GraphqlAdmin) {
  return ensureDefinition(
    admin,
    PROVIDER_PROFILE_TYPE,
    "Provider Profile",
    PROVIDER_PROFILE_FIELD_DEFINITIONS,
  );
}

export function validateProviderApplicationSubmission(
  payload: Partial<ProviderApplicationSubmission>,
) {
  const errors: Record<string, string> = {};

  const email = String(payload.email || "").trim();
  if (!email) {
    errors.email = "Correo electronico es obligatorio.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Introduce un correo electronico valido.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

function mapRequestFields(payload: {
  submissionId: string;
  status: RequestStatus;
  providerSlug: string;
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
  accountHolder: string;
  taxId: string;
  iban: string;
  bankName: string;
  bankCountry: string;
  serviceCategories: string[];
  description: string;
  openingHours: string;
  websiteUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  logoSourceUrl: string;
  gallerySourceUrls: string;
  declineReason: string;
  submittedAt: string;
  reviewedAt: string;
  reviewedByEmail: string;
  providerProfileHandle: string;
  providerProfileId: string;
}) {
  const mappings: Array<[string, string]> = [
    ["submission_id", payload.submissionId],
    ["status", payload.status],
    ["provider_slug", payload.providerSlug],
    ["display_name", payload.displayName],
    ["legal_name", payload.legalName],
    ["catalog_vendor_name", payload.catalogVendorName],
    ["contact_name", payload.contactName],
    ["email", payload.email],
    ["phone", payload.phone],
    ["whatsapp", payload.whatsapp],
    ["address_line_1", payload.addressLine1],
    ["address_line_2", payload.addressLine2],
    ["city", payload.city],
    ["postal_code", payload.postalCode],
    ["province_or_region", payload.provinceOrRegion],
    ["country", payload.country],
    ["google_place_id", payload.googlePlaceId],
    ["latitude", payload.latitude],
    ["longitude", payload.longitude],
    ["account_holder", payload.accountHolder],
    ["tax_id", payload.taxId],
    ["iban", payload.iban],
    ["bank_name", payload.bankName],
    ["bank_country", payload.bankCountry],
    ["description", payload.description],
    ["opening_hours", payload.openingHours],
    ["website_url", payload.websiteUrl],
    ["instagram_url", payload.instagramUrl],
    ["facebook_url", payload.facebookUrl],
    ["tiktok_url", payload.tiktokUrl],
    ["youtube_url", payload.youtubeUrl],
    ["logo_source_url", payload.logoSourceUrl],
    ["gallery_source_urls", payload.gallerySourceUrls],
    ["decline_reason", payload.declineReason],
    ["submitted_at", payload.submittedAt],
    ["reviewed_at", payload.reviewedAt],
    ["reviewed_by_email", payload.reviewedByEmail],
    ["provider_profile_handle", payload.providerProfileHandle],
    ["provider_profile_id", payload.providerProfileId],
  ];

  const fields = mappings
    .filter(([, value]) => value !== "")
    .map(([key, value]) => ({ key, value }));

  if (payload.serviceCategories.length) {
    fields.push({
      key: "service_categories",
      value: JSON.stringify(payload.serviceCategories),
    });
  }

  return fields;
}

export async function createProviderApplicationRequest(
  admin: GraphqlAdmin,
  payload: ProviderApplicationSubmission,
) {
  await ensureProviderApplicationRequestDefinition(admin);

  const email = String(payload.email || "").trim().toLowerCase();
  const existingRequest = await findProviderApplicationRequestByEmail(admin, email);
  if (existingRequest) {
    throw new Error("Ya existe una solicitud de proveedor para este correo.");
  }
  const existingProfile = await findProviderProfileByEmail(admin, email);
  if (existingProfile) {
    throw new Error("Ya existe un perfil de proveedor para este correo, incluso si está archivado.");
  }
  const pendingValue = "Pendiente de completar por el proveedor";
  const baseSlug = slugify(email.split("@")[0]) || "proveedor";

  const submissionId = buildSubmissionId();
  const providerSlug = `${baseSlug}-${submissionId.slice(-6)}`;
  const requestPayload = {
    submissionId,
    status: "pending" as RequestStatus,
    providerSlug,
    displayName: `Solicitud de acceso · ${email}`,
    legalName: pendingValue,
    catalogVendorName: pendingValue,
    contactName: pendingValue,
    email,
    phone: pendingValue,
    whatsapp: pendingValue,
    addressLine1: pendingValue,
    // This legacy metaobject field is already marked required in Shopify.  The
    // public access form deliberately does not collect an address, so retain a
    // harmless placeholder until the approved provider completes their profile.
    addressLine2: pendingValue,
    city: pendingValue,
    postalCode: pendingValue,
    provinceOrRegion: pendingValue,
    country: pendingValue,
    googlePlaceId: "",
    latitude: "",
    longitude: "",
    accountHolder: pendingValue,
    taxId: pendingValue,
    iban: pendingValue,
    bankName: pendingValue,
    bankCountry: pendingValue,
    serviceCategories: ["pending_profile_completion"],
    description: pendingValue,
    openingHours: pendingValue,
    websiteUrl: "",
    instagramUrl: "",
    facebookUrl: "",
    tiktokUrl: "",
    youtubeUrl: "",
    logoSourceUrl: "",
    gallerySourceUrls: "",
    declineReason: "",
    submittedAt: new Date().toISOString(),
    reviewedAt: "",
    reviewedByEmail: "",
    providerProfileHandle: "",
    providerProfileId: "",
  };

  const data = await shopifyGraphql<{
    metaobjectCreate: {
      metaobject: MetaobjectNode | null;
      userErrors: Array<{ message: string }>;
    };
  }>(
    admin,
    `#graphql
      mutation CreateProviderApplicationRequest($metaobject: MetaobjectCreateInput!) {
        metaobjectCreate(metaobject: $metaobject) {
          metaobject {
            id
            handle
            displayName
            fields {
              key
              value
              type
            }
          }
          userErrors {
            message
          }
        }
      }`,
    {
      metaobject: {
        type: PROVIDER_APPLICATION_REQUEST_TYPE,
        handle: submissionId,
        fields: mapRequestFields(requestPayload),
      },
    },
  );

  assertUserErrors(
    data.metaobjectCreate.userErrors,
    "No se pudo crear la solicitud pendiente.",
  );

  if (!data.metaobjectCreate.metaobject) {
    throw new Error("Shopify no devolvio la solicitud creada.");
  }

  return parseApplicationNode(data.metaobjectCreate.metaobject);
}

export async function listProviderApplicationRequests(admin: GraphqlAdmin) {
  await ensureProviderApplicationRequestDefinition(admin);

  const nodes: MetaobjectNode[] = [];
  let after: string | null = null;

  do {
    const data = await shopifyGraphql<{
      metaobjects: {
        nodes: MetaobjectNode[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    }>(
      admin,
      `#graphql
        query ListProviderApplicationRequests($type: String!, $after: String) {
          metaobjects(type: $type, first: 100, after: $after) {
            pageInfo { hasNextPage endCursor }
            nodes {
              id
              handle
              displayName
              fields {
                key
                value
                type
              }
            }
          }
        }`,
      { type: PROVIDER_APPLICATION_REQUEST_TYPE, after },
    );
    nodes.push(...data.metaobjects.nodes);
    after = data.metaobjects.pageInfo.hasNextPage
      ? data.metaobjects.pageInfo.endCursor
      : null;
  } while (after);

  return nodes
    .map(parseApplicationNode)
    .sort((left, right) => {
      const leftDate = new Date(left.reviewedAt || left.submittedAt).getTime();
      const rightDate = new Date(right.reviewedAt || right.submittedAt).getTime();
      return rightDate - leftDate;
    });
}

export async function findProviderApplicationRequestByEmail(
  admin: GraphqlAdmin,
  email: string,
) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return null;

  const requests = await listProviderApplicationRequests(admin);
  return requests.find((request) => request.email.trim().toLowerCase() === normalizedEmail) || null;
}

export async function listProviderProfiles(admin: GraphqlAdmin) {
  await ensureProviderProfileDefinition(admin);
  const nodes: MetaobjectNode[] = [];
  let after: string | null = null;

  do {
    const data = await shopifyGraphql<{
      metaobjects: {
        nodes: MetaobjectNode[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    }>(
      admin,
      `#graphql
        query ListProviderProfiles($type: String!, $after: String) {
          metaobjects(type: $type, first: 100, after: $after) {
            pageInfo { hasNextPage endCursor }
            nodes {
              id
              handle
              displayName
              fields {
                key
                value
                type
              }
            }
          }
        }`,
      { type: PROVIDER_PROFILE_TYPE, after },
    );
    nodes.push(...data.metaobjects.nodes);
    after = data.metaobjects.pageInfo.hasNextPage
      ? data.metaobjects.pageInfo.endCursor
      : null;
  } while (after);

  return nodes.map(parseProviderProfileNode);
}

export async function findProviderProfileByEmail(
  admin: GraphqlAdmin,
  email: string,
) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return null;
  const profiles = await listProviderProfiles(admin);
  return profiles.find((profile) => profile.email.trim().toLowerCase() === normalizedEmail) || null;
}

export async function listApprovedProviderProfiles(admin: GraphqlAdmin) {
  return (await listProviderProfiles(admin))
    .filter((profile) => profile.status === "approved");
}

export async function updateProviderProfileLogo(
  admin: GraphqlAdmin,
  profileId: string,
  logoSourceUrl: string,
) {
  const data = await shopifyGraphql<{
    metaobjectUpdate: {
      metaobject: { id: string; handle: string } | null;
      userErrors: Array<{ message: string }>;
    };
  }>(
    admin,
    `#graphql
      mutation UpdateProviderProfileLogo($id: ID!, $metaobject: MetaobjectUpdateInput!) {
        metaobjectUpdate(id: $id, metaobject: $metaobject) {
          metaobject { id handle }
          userErrors { message }
        }
      }
    `,
    {
      id: profileId,
      metaobject: {
        fields: [{ key: "logo_source_url", value: logoSourceUrl }],
      },
    },
  );

  assertUserErrors(
    data.metaobjectUpdate.userErrors,
    "No se pudo actualizar la imagen del proveedor.",
  );

  if (!data.metaobjectUpdate.metaobject) {
    throw new Error("Shopify no devolvio el proveedor actualizado.");
  }

  return data.metaobjectUpdate.metaobject;
}

export async function getProviderApplicationRequest(
  admin: GraphqlAdmin,
  id: string,
) {
  await ensureProviderApplicationRequestDefinition(admin);

  const data = await shopifyGraphql<{
    metaobject: MetaobjectNode | null;
  }>(
    admin,
    `#graphql
      query ProviderApplicationRequestById($id: ID!) {
        metaobject(id: $id) {
          id
          handle
          displayName
          fields {
            key
            value
            type
          }
        }
      }`,
    { id },
  );

  return data.metaobject ? parseApplicationNode(data.metaobject) : null;
}

export async function getProviderApplicationRequestByHandle(
  admin: GraphqlAdmin,
  handle: string,
) {
  await ensureProviderApplicationRequestDefinition(admin);

  const data = await shopifyGraphql<{
    metaobjectByHandle: MetaobjectNode | null;
  }>(
    admin,
    `#graphql
      query ProviderApplicationRequestByHandle($handle: MetaobjectHandleInput!) {
        metaobjectByHandle(handle: $handle) {
          id
          handle
          displayName
          fields {
            key
            value
            type
          }
        }
      }`,
    {
      handle: {
        type: PROVIDER_APPLICATION_REQUEST_TYPE,
        handle,
      },
    },
  );

  return data.metaobjectByHandle
    ? parseApplicationNode(data.metaobjectByHandle)
    : null;
}

function customerNameParts(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts.shift() || "Proveedor",
    lastName: parts.join(" "),
  };
}

/**
 * Finds or creates the Customer that Shopify Customer Accounts will authenticate.
 *
 * This deliberately compares normalized email addresses after the search. Shopify's
 * search syntax is useful to narrow candidates, but must not be our authorization
 * rule. The persisted Customer GID is the sole identity used after approval.
 */
export async function ensureProviderCustomer(
  admin: GraphqlAdmin,
  application: ProviderApplicationRecord,
) {
  const email = application.email.trim().toLowerCase();
  if (!email) throw new Error("La solicitud no tiene un correo de proveedor.");

  const existing = await shopifyGraphql<{
    customers: { nodes: Array<{ id: string; email: string | null }> };
  }>(
    admin,
    `#graphql
      query ProviderCustomerByEmail($query: String!) {
        customers(first: 10, query: $query) {
          nodes { id email }
        }
      }`,
    { query: `email:${email}` },
  );
  const matchingCustomer = existing.customers.nodes.find(
    (customer) => customer.email?.trim().toLowerCase() === email,
  );
  if (matchingCustomer) return matchingCustomer.id;

  const { firstName, lastName } = customerNameParts(application.contactName);
  const created = await shopifyGraphql<{
    customerCreate: {
      customer: { id: string; email: string | null } | null;
      userErrors: Array<{ message: string }>;
    };
  }>(
    admin,
    `#graphql
      mutation CreateProviderCustomer($input: CustomerInput!) {
        customerCreate(input: $input) {
          customer { id email }
          userErrors { message }
        }
      }`,
    { input: { email, firstName, lastName } },
  );
  assertUserErrors(
    created.customerCreate.userErrors,
    "No se pudo crear la cuenta de cliente del proveedor.",
  );
  if (!created.customerCreate.customer?.id) {
    throw new Error("Shopify no devolvió la cuenta de cliente creada.");
  }
  return created.customerCreate.customer.id;
}

export async function linkProviderCustomer(
  application: ProviderApplicationRecord,
  customerId: string,
) {
  return db.providerCustomerAuthorization.upsert({
    where: { applicationHandle: application.handle },
    create: {
      applicationHandle: application.handle,
      customerId,
      email: application.email.trim().toLowerCase(),
    },
    update: {
      customerId,
      email: application.email.trim().toLowerCase(),
    },
  });
}

async function updateProviderApplicationRequestStatus(
  admin: GraphqlAdmin,
  id: string,
  payload: {
    status: RequestStatus;
    reviewedAt: string;
    reviewedByEmail: string;
    declineReason: string;
    providerProfileHandle: string;
    providerProfileId: string;
  },
) {
  const data = await shopifyGraphql<{
    metaobjectUpdate: {
      metaobject: { id: string } | null;
      userErrors: Array<{ message: string }>;
    };
  }>(
    admin,
    `#graphql
      mutation UpdateProviderApplicationRequest($id: ID!, $metaobject: MetaobjectUpdateInput!) {
        metaobjectUpdate(id: $id, metaobject: $metaobject) {
          metaobject {
            id
          }
          userErrors {
            message
          }
        }
      }`,
    {
      id,
      metaobject: {
        fields: [
          { key: "status", value: payload.status },
          { key: "reviewed_at", value: payload.reviewedAt },
          { key: "reviewed_by_email", value: payload.reviewedByEmail },
          { key: "decline_reason", value: payload.declineReason },
          { key: "provider_profile_handle", value: payload.providerProfileHandle },
          { key: "provider_profile_id", value: payload.providerProfileId },
        ],
      },
    },
  );

  assertUserErrors(
    data.metaobjectUpdate.userErrors,
    "No se pudo actualizar el estado de la solicitud.",
  );
}

export async function approveProviderApplicationRequest(
  admin: GraphqlAdmin,
  application: ProviderApplicationRecord,
  reviewedByEmail: string,
) {
  if (application.status !== "pending") {
    throw new Error("Solo se pueden aprobar solicitudes en estado pendiente.");
  }
  const existingProfile = await findProviderProfileByEmail(admin, application.email);
  if (existingProfile) {
    throw new Error("No se puede aprobar: ya existe un perfil de proveedor para este correo, incluso si está archivado.");
  }

  await updateProviderApplicationRequestStatus(admin, application.id, {
    status: "approved",
    reviewedAt: new Date().toISOString(),
    reviewedByEmail,
    declineReason: "",
    providerProfileHandle: "",
    providerProfileId: "",
  });
}

export async function declineProviderApplicationRequest(
  admin: GraphqlAdmin,
  applicationId: string,
  declineReason: string,
  reviewedByEmail: string,
) {
  const trimmedReason = declineReason.trim();
  if (!trimmedReason) {
    throw new Error("Debes informar un motivo de rechazo.");
  }

  await updateProviderApplicationRequestStatus(admin, applicationId, {
    status: "declined",
    reviewedAt: new Date().toISOString(),
    reviewedByEmail,
    declineReason: trimmedReason,
    providerProfileHandle: "",
    providerProfileId: "",
  });
}
