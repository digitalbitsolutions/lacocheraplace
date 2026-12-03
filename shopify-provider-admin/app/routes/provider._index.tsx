import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { Form, Link, useActionData, useLoaderData, useNavigation } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import { ProviderBusinessHours } from "../components/provider-business-hours";
import { defaultBusinessHours, WEEK_DAYS } from "../models/business-hours";
import { requireProviderCustomerSession, usesNativeProviderAccounts } from "../models/provider-customer-auth.server";
import { getProviderPortalProfile, requireProviderPortalSession, saveProviderPortalProfile, uploadProviderPortalLogo } from "../models/provider-portal.server";
import { noCacheHeaders } from "../utils/no-cache";

async function identity(request: Request) { return usesNativeProviderAccounts() ? requireProviderCustomerSession(request) : requireProviderPortalSession(request); }

function businessHoursFromNativeFields(data: FormData, country: string) {
  const hasOpenDay = WEEK_DAYS.some((day) => data.get(`businessHours.${day}.open`) === "1");
  if (!hasOpenDay) return "";
  const hours = defaultBusinessHours(country.toLocaleLowerCase("es").includes("espa") ? "Europe/Madrid" : "America/Lima");
  for (const day of WEEK_DAYS) {
    if (data.get(`businessHours.${day}.open`) !== "1") continue;
    const start = String(data.get(`businessHours.${day}.interval.0.start`) || "");
    const end = String(data.get(`businessHours.${day}.interval.0.end`) || "");
    if (!start || !end) continue;
    hours.weekly_hours[day] = { status: "open", intervals: [{ start, end, ends_next_day: end < start }] };
  }
  return JSON.stringify(hours);
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const session = await identity(request);
  const profile = await getProviderPortalProfile(session.applicationHandle, session.email);
  return json({ email: session.email, profile, profileSaved: new URL(request.url).searchParams.get("profile_saved") === "1", googleKey: process.env.GOOGLE_MAPS_BROWSER_API_KEY || "" }, { headers: noCacheHeaders() });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const session = await identity(request);
  const data = await request.formData();
  const value = (key: string) => String(data.get(key) || "").trim();
  try {
    const submittedBusinessHours = value("businessHours") || businessHoursFromNativeFields(data, value("country"));
    console.info("provider_profile_save", {
      business_hours_present: Boolean(submittedBusinessHours),
      business_hours_length: submittedBusinessHours.length,
    });
    const logo = data.get("logo");
    await saveProviderPortalProfile(session.applicationHandle, session.email, {
      displayName: value("displayName"), legalName: value("legalName"), catalogVendorName: value("catalogVendorName"), contactName: value("contactName"), email: session.email,
      phone: value("phone"), whatsapp: value("whatsapp"), addressLine1: value("addressLine1"), addressLine2: value("addressLine2"), city: value("city"), postalCode: value("postalCode"), provinceOrRegion: value("provinceOrRegion"), country: value("country"), googlePlaceId: value("googlePlaceId"), latitude: value("latitude"), longitude: value("longitude"),
      description: value("description"), openingHours: value("openingHours"), businessHours: submittedBusinessHours, websiteUrl: value("websiteUrl"),
      logoSourceUrl: logo instanceof File && logo.size > 0 ? await uploadProviderPortalLogo(logo) : value("logoSourceUrl"),
    });
    return redirect("/provider?profile_saved=1", { headers: noCacheHeaders() });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "No se pudo guardar el perfil." }, { status: 400, headers: noCacheHeaders() });
  }
};

type Address = { addressLine1: string; city: string; provinceOrRegion: string; postalCode: string; country: string; googlePlaceId: string; latitude: string; longitude: string };
function AddressPicker({ profile, apiKey }: { profile: Address; apiKey: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [address, setAddress] = useState(profile);
  const [status, setStatus] = useState(apiKey ? "Busca y selecciona la dirección exacta de tu negocio." : "No se pudo cargar la validación de dirección.");
  useEffect(() => {
    if (!apiKey || !mount.current) return;
    let disposed = false;
    (async () => {
      const scriptId = "provider-google-maps-places";
      if (!document.getElementById(scriptId)) await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.id = scriptId;
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&v=weekly&loading=async`;
        script.async = true; script.onload = () => resolve(); script.onerror = () => reject(new Error("Google Maps no pudo cargarse.")); document.head.appendChild(script);
      });
      await new Promise<void>((resolve, reject) => {
        const deadline = Date.now() + 10000;
        const waitForPlaces = () => {
          const maps = (window as any).google?.maps;
          if (maps?.importLibrary || maps?.places?.PlaceAutocompleteElement) return resolve();
          if (Date.now() >= deadline) return reject(new Error("Google Places no pudo cargarse."));
          window.setTimeout(waitForPlaces, 50);
        };
        waitForPlaces();
      });
      const maps = (window as any).google.maps;
      const PlaceAutocompleteElement = maps.importLibrary ? (await maps.importLibrary("places")).PlaceAutocompleteElement : maps.places?.PlaceAutocompleteElement;
      if (!PlaceAutocompleteElement) throw new Error("Google Places no pudo cargarse.");
      if (disposed || !mount.current) return;
      const picker = new PlaceAutocompleteElement({ includedRegionCodes: ["pe"] });
      picker.placeholder = "Busca la dirección en Google Maps";
      picker.addEventListener("gmp-select", async (event: any) => {
        try {
          const place = event.placePrediction.toPlace();
          await place.fetchFields({ fields: ["id", "formattedAddress", "addressComponents", "location"] });
          const components = new Map((place.addressComponents || []).flatMap((item: any) => (item.types || []).map((type: string) => [type, item.longText])));
          const country = components.get("country") || "";
          const city = components.get("locality") || components.get("administrative_area_level_2") || "";
          const provinceOrRegion = components.get("administrative_area_level_1") || "";
          const latitude = place.location?.lat?.(), longitude = place.location?.lng?.();
          if (country !== "Perú" || !city || !provinceOrRegion || !place.id || !Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error("Selecciona una dirección completa dentro de Perú.");
          setAddress({ addressLine1: place.formattedAddress || "", city, provinceOrRegion, postalCode: components.get("postal_code") || "", country, googlePlaceId: place.id, latitude: String(latitude), longitude: String(longitude) });
          setStatus("Dirección validada. Ciudad, región y coordenadas se guardarán automáticamente.");
        } catch (error) { setAddress({ ...profile, googlePlaceId: "", latitude: "", longitude: "" }); setStatus(error instanceof Error ? error.message : "No se pudo validar la dirección."); }
      });
      mount.current.replaceChildren(picker);
    })().catch((error) => !disposed && setStatus(error instanceof Error ? error.message : "No se pudo cargar Google Maps."));
    return () => { disposed = true; };
  }, [apiKey, profile]);
  return <div style={{ ...label, gridColumn: "1 / -1" }}><span>Dirección validada por Google *</span><div ref={mount} style={{ minHeight: 42 }} />{address.addressLine1 ? <p style={{ margin: 0, fontWeight: 400 }}>{address.addressLine1}<br />{[address.city, address.provinceOrRegion, address.postalCode, address.country].filter(Boolean).join(", ")}</p> : null}<p role="status" style={{ margin: 0, fontWeight: 400, color: address.googlePlaceId ? "#16803c" : "#b42318" }}>{status}</p>{Object.entries(address).map(([name, fieldValue]) => <input key={name} name={name} type="hidden" value={fieldValue} readOnly />)}</div>;
}

export default function ProviderPortal() {
  const { email, profile, profileSaved, googleKey } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const navigation = useNavigation();
  const saving = navigation.state === "submitting";
  const uploadingLogo = saving && navigation.formData?.get("logo") instanceof File && navigation.formData.get("logo")?.size > 0;
  const field = (name: string, text: string, required = false, type = "text") => <label style={label}>{text}<input name={name} type={type} required={required} defaultValue={profile[name as keyof typeof profile]} style={input} /></label>;
  return <main style={page}><p style={{ color: "#0b5fff", fontWeight: 700 }}>LA COCHERA PLACE · PROVEEDORES</p><h1>Bienvenido a tu panel de proveedor</h1><p><Link to="/provider/products">Gestionar mis productos →</Link></p><p>Tu acceso está activo para <strong>{email}</strong>.</p><section style={profileSection}><h2>Completa tu perfil</h2><p>Gestiona los datos de tu negocio e imagen corporativa.</p><Form method="post" encType="multipart/form-data"><div style={grid}>{field("displayName", "Nombre comercial", true)}{field("legalName", "Razón social")}{field("catalogVendorName", "Nombre para el catálogo")}{field("contactName", "Persona de contacto")}{field("phone", "Teléfono")}{field("whatsapp", "WhatsApp")}<AddressPicker profile={profile} apiKey={googleKey} />{field("addressLine2", "Dirección (complemento)")}{field("websiteUrl", "Web", false, "url")}<label style={label}>Logo<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" disabled={saving} style={input} /><small style={{ fontWeight: 400 }}>PNG, JPG o WebP; hasta 5 MB.</small></label><input name="logoSourceUrl" type="hidden" value={profile.logoSourceUrl} readOnly />{profile.logoSourceUrl ? <img src={profile.logoSourceUrl} alt="Logo actual" width={96} height={96} style={{ objectFit: "contain", border: "1px solid #d9e2ec", borderRadius: 8 }} /> : null}</div><label style={{ ...label, marginTop: 16 }}>Descripción<textarea name="description" defaultValue={profile.description} style={{ ...input, minHeight: 110 }} /></label><input name="openingHours" type="hidden" value={profile.openingHours} readOnly /><ProviderBusinessHours value={profile.businessHours} country={profile.country} disabled={saving} />{profileSaved ? <p style={{ color: "#16803c" }}>Perfil guardado correctamente.</p> : null}{saving ? <p role="status" style={{ color: "#0b5fff" }}>{uploadingLogo ? "Subiendo y procesando el logo en Shopify..." : "Guardando perfil..."}</p> : null}{result?.error ? <p role="alert" style={{ color: "#b42318" }}>{result.error}</p> : null}<button type="submit" disabled={saving} style={{ ...button, opacity: saving ? 0.7 : 1 }}>{uploadingLogo ? "Subiendo logo..." : saving ? "Guardando..." : "Guardar perfil"}</button></Form></section></main>;
}

const page = { maxWidth: 980, margin: "48px auto", padding: "0 24px", fontFamily: "Inter, Arial, sans-serif", color: "#102a43" };
const profileSection = { marginTop: 32, padding: 24, border: "1px solid #d9e2ec", borderRadius: 16 };
const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 };
const label = { display: "grid", gap: 6, fontWeight: 600, fontSize: 14 };
const input = { width: "100%", boxSizing: "border-box" as const, padding: 10, borderRadius: 8, border: "1px solid #9fb3c8", font: "inherit" };
const button = { marginTop: 20, padding: "12px 18px", border: 0, borderRadius: 8, background: "#0b5fff", color: "white", fontWeight: 700 };
