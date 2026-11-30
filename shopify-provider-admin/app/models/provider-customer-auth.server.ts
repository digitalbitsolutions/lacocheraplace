import { createCookie, redirect } from "@remix-run/node";
import { createHash, randomBytes } from "node:crypto";
import db from "../db.server";
import { noCacheHeaders } from "../utils/no-cache";

type ProviderIdentity = {
  customerId: string;
  applicationHandle: string;
  email: string;
};

type OpenIdConfiguration = {
  authorization_endpoint: string;
  token_endpoint: string;
};

type CustomerApiConfiguration = {
  graphql_api: string;
};

type CustomerApiPayload = {
  data?: { customer?: { id?: string } };
  errors?: Array<{ message?: string; extensions?: { code?: string } }>;
};

const SESSION_TTL_SECONDS = 60 * 60 * 8;
const AUTH_TTL_SECONDS = 60 * 10;

function appUrl() {
  const value = String(process.env.SHOPIFY_APP_URL || "").trim();
  if (!value) throw new Error("No se configuró la URL del portal de proveedores.");
  return value;
}
function shopDomain() {
  const value = String(process.env.SHOPIFY_SHOP || "").trim();
  if (!value) throw new Error("No se configuró la tienda del portal.");
  return value;
}

function cookieSecrets() {
  const secret = process.env.PROVIDER_PORTAL_COOKIE_SECRET;
  if (secret) return [secret];
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta PROVIDER_PORTAL_COOKIE_SECRET para las sesiones de proveedor.");
  }
  return ["provider-portal-development-secret"];
}

const nativeSessionCookie = createCookie("laco_provider_customer", {
  httpOnly: true,
  path: "/provider",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  secrets: cookieSecrets(),
  maxAge: SESSION_TTL_SECONDS,
});

const oauthTransactionCookie = createCookie("laco_provider_customer_oauth", {
  httpOnly: true,
  path: "/provider/auth",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  secrets: cookieSecrets(),
  maxAge: AUTH_TTL_SECONDS,
});

export function usesNativeProviderAccounts() {
  return process.env.PROVIDER_CUSTOMER_ACCOUNTS_ENABLED === "true";
}

function randomUrlToken() {
  return randomBytes(32).toString("base64url");
}

function providerReturnTo(value?: string | null) {
  // Provider routes are the only valid post-login destinations. This prevents
  // an authentication link from becoming an open redirect.
  return value === "/provider/products" ? value : "/provider";
}

function authDiagnosticEnabled() {
  return process.env.PROVIDER_AUTH_DIAG === "1";
}

function authRequestId() {
  return randomBytes(9).toString("base64url");
}

function scrubDiagnostic(value: unknown) {
  if (typeof value !== "string") return value ?? null;
  return value
    .replace(/(Bearer\s+)[^\s]+/gi, "$1[REDACTED]")
    .replace(/(access[_-]?token|id[_-]?token|code_verifier|code|state|nonce)\s*[:=]\s*[^\s,;&]+/gi, "$1=[REDACTED]")
    .slice(0, 240);
}

function authDiagnostic(rid: string, stage: string, details: Record<string, unknown>) {
  if (!authDiagnosticEnabled()) return;
  // Do not add tokens, authorization codes, cookies, state, nonce, or verifier
  // values here. Passenger receives this output in the production app log.
  console.info("provider_auth_diag", JSON.stringify({ rid, stage, ...details }));
}

function pkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

async function openIdConfiguration(): Promise<OpenIdConfiguration> {
  const response = await fetch(`https://${shopDomain()}/.well-known/openid-configuration`);
  if (!response.ok) throw new Error("No se pudo descubrir el login de Shopify Customer Accounts.");
  return response.json() as Promise<OpenIdConfiguration>;
}

async function customerApiConfiguration(): Promise<CustomerApiConfiguration> {
  const response = await fetch(`https://${shopDomain()}/.well-known/customer-account-api`);
  if (!response.ok) throw new Error("No se pudo descubrir Customer Account API.");
  return response.json() as Promise<CustomerApiConfiguration>;
}

function customerClientId() {
  const value = String(process.env.SHOPIFY_API_KEY || process.env.SHOPIFY_CLIENT_ID || "").trim();
  if (!value) throw new Error("No se configuró el client ID de Shopify.");
  return value;
}

export async function beginProviderCustomerLogin(returnTo?: string | null) {
  if (!usesNativeProviderAccounts()) {
    throw redirect("/provider/access-required", { headers: noCacheHeaders() });
  }

  const state = randomUrlToken();
  const nonce = randomUrlToken();
  const verifier = randomUrlToken();
  const callbackUrl = new URL("/provider/auth/callback", appUrl()).toString();
  const discovery = await openIdConfiguration();
  const authorizationUrl = new URL(discovery.authorization_endpoint);
  authorizationUrl.searchParams.set("scope", "openid email customer-account-api:full");
  authorizationUrl.searchParams.set("client_id", customerClientId());
  authorizationUrl.searchParams.set("response_type", "code");
  authorizationUrl.searchParams.set("redirect_uri", callbackUrl);
  authorizationUrl.searchParams.set("state", state);
  authorizationUrl.searchParams.set("nonce", nonce);
  authorizationUrl.searchParams.set("code_challenge", pkceChallenge(verifier));
  authorizationUrl.searchParams.set("code_challenge_method", "S256");
  authorizationUrl.searchParams.set("locale", "es");
  authorizationUrl.searchParams.set("region_country", "PE");

  return {
    location: authorizationUrl.toString(),
    cookie: await oauthTransactionCookie.serialize({
      state, nonce, verifier, returnTo: providerReturnTo(returnTo),
    }),
  };
}

function decodeJwtPayload(token: string) {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { nonce?: string };
  } catch {
    return null;
  }
}

async function customerIdFromAccessToken(accessToken: string, rid: string) {
  const api = await customerApiConfiguration();
  const response = await fetch(api.graphql_api, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: accessToken,
    },
    body: JSON.stringify({ query: "query ProviderIdentity { customer { id } }" }),
  });
  const raw = await response.clone().text();
  let diagnosticPayload: CustomerApiPayload | null = null;
  try {
    diagnosticPayload = JSON.parse(raw) as CustomerApiPayload;
  } catch {
    // The normal response parsing below retains the existing error semantics.
  }
  const payload = (await response.json()) as CustomerApiPayload;
  const errors = diagnosticPayload?.errors || payload.errors || [];
  authDiagnostic(rid, "customer_api", {
    status: response.status,
    content_type: response.headers.get("content-type")?.slice(0, 80) || null,
    www_authenticate: scrubDiagnostic(response.headers.get("www-authenticate")),
    shopify_request_id: response.headers.get("x-request-id"),
    graphql_host: new URL(api.graphql_api).host,
    graphql_path: new URL(api.graphql_api).pathname,
    authorization_format: "raw_access_token",
    explicit_origin: false,
    explicit_user_agent: false,
    token_length: accessToken.length,
    response_is_json: diagnosticPayload !== null,
    response_head: diagnosticPayload === null ? scrubDiagnostic(raw.slice(0, 120)) : null,
    graphql_error_count: errors.length,
    graphql_error_messages: errors.slice(0, 3).map((error) => scrubDiagnostic(error.message)).filter(Boolean),
    graphql_error_codes: errors.slice(0, 3).map((error) => scrubDiagnostic(error.extensions?.code)).filter(Boolean),
    has_customer_id: typeof payload.data?.customer?.id === "string",
  });
  const customerId = payload.data?.customer?.id;
  if (!response.ok || payload.errors?.length || !customerId) {
    throw new Error("Shopify no pudo verificar la identidad de la cuenta de proveedor.");
  }
  return customerId;
}

async function clientCredentialsToken() {
  const response = await fetch(`https://${shopDomain()}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: customerClientId(),
      client_secret: process.env.SHOPIFY_API_SECRET,
      grant_type: "client_credentials",
    }),
  });
  const payload = (await response.json()) as { access_token?: string };
  if (!response.ok || !payload.access_token) throw new Error("No se pudo autorizar la validación del proveedor.");
  return payload.access_token;
}

async function providerIdentityForCustomer(customerId: string): Promise<ProviderIdentity | null> {
  const authorization = await db.providerCustomerAuthorization.findUnique({
    where: { customerId },
  });
  return authorization
    ? {
        customerId,
        applicationHandle: authorization.applicationHandle,
        email: authorization.email,
      }
    : null;
}

export async function completeProviderCustomerLogin(request: Request) {
  const rid = authRequestId();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const transaction = await oauthTransactionCookie.parse(request.headers.get("Cookie")) as
    | { state?: string; nonce?: string; verifier?: string; returnTo?: string }
    | undefined;
  if (!code || !state || !transaction?.verifier || transaction.state !== state) {
    throw new Response("No se pudo validar el inicio de sesión de proveedor.", { status: 400, headers: noCacheHeaders() });
  }

  const discovery = await openIdConfiguration();
  const callbackUrl = new URL("/provider/auth/callback", appUrl()).toString();
  const tokenResponse = await fetch(discovery.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: customerClientId(),
      code,
      redirect_uri: callbackUrl,
      code_verifier: transaction.verifier,
    }),
  });
  const tokenRaw = await tokenResponse.clone().text();
  let tokenDiagnostic: Record<string, unknown> | null = null;
  try {
    tokenDiagnostic = JSON.parse(tokenRaw) as Record<string, unknown>;
  } catch {
    // Preserve the existing JSON parsing and failure behavior below.
  }
  const tokenPayload = (await tokenResponse.json()) as { access_token?: string; id_token?: string };
  const tokenClaims = tokenPayload.id_token ? decodeJwtPayload(tokenPayload.id_token) : null;
  authDiagnostic(rid, "token_exchange", {
    status: tokenResponse.status,
    content_type: tokenResponse.headers.get("content-type")?.slice(0, 80) || null,
    response_is_json: tokenDiagnostic !== null,
    response_fields: tokenDiagnostic ? Object.keys(tokenDiagnostic).filter((key) => !/(token|code)/i.test(key)) : [],
    error: scrubDiagnostic(typeof tokenDiagnostic?.error === "string" ? tokenDiagnostic.error : null),
    error_description: scrubDiagnostic(typeof tokenDiagnostic?.error_description === "string" ? tokenDiagnostic.error_description : null),
    has_access_token: Boolean(tokenPayload.access_token),
    has_id_token: Boolean(tokenPayload.id_token),
    nonce_matches: tokenClaims?.nonce === transaction.nonce,
  });
  if (!tokenResponse.ok || !tokenPayload.access_token || tokenClaims?.nonce !== transaction.nonce) {
    throw new Response("Shopify rechazó el inicio de sesión de proveedor.", { status: 401, headers: noCacheHeaders() });
  }

  const customerId = await customerIdFromAccessToken(tokenPayload.access_token, rid);
  const identity = await providerIdentityForCustomer(customerId);
  if (!identity) throw new Response("Esta cuenta de cliente no está autorizada como proveedor.", { status: 403, headers: noCacheHeaders() });

  return {
    sessionCookie: await nativeSessionCookie.serialize(identity),
    returnTo: providerReturnTo(transaction.returnTo),
  };
}

export async function requireProviderCustomerSession(request: Request) {
  const rid = authRequestId();
  const url = new URL(request.url);
  const cookieHeader = request.headers.get("Cookie") || "";
  const identity = await nativeSessionCookie.parse(cookieHeader) as ProviderIdentity | undefined;
  authDiagnostic(rid, "provider_session", {
    path: url.pathname,
    native_cookie_received: /(?:^|;\s*)laco_provider_customer=/.test(cookieHeader),
    session_valid: Boolean(identity?.customerId && identity.applicationHandle),
  });
  if (!identity?.customerId || !identity.applicationHandle) {
    const returnTo = providerReturnTo(url.pathname === "/provider/products" ? url.pathname : null);
    throw redirect(`/provider/access-required?return_to=${encodeURIComponent(returnTo)}`, { headers: noCacheHeaders() });
  }
  return identity;
}

