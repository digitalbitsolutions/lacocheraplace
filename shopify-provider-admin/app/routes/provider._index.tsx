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
if (typeof document !== "undefined" && !(window as Window & { providerDashboardNavigation?: boolean }).providerDashboardNavigation) {
  (window as Window & { providerDashboardNavigation?: boolean }).providerDashboardNavigation = true;
  document.addEventListener("click", (event) => {
    const target = event.target;
    const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
    const item = element?.closest("aside span"); const text = item?.textContent || "";
    const destination = text.includes("Servicios") ? "/provider/services" : text.includes("Inventario") ? "/provider/inventory" : text.includes("Analit") ? "/provider/analytics" : text.includes("Marketing") ? "/provider/marketing" : null;
    if (destination) window.location.assign(destination);
  });
  document.querySelectorAll("aside span").forEach((item) => { if (item.textContent?.includes("Pedidos") || item.textContent?.includes("Marketing")) (item as HTMLElement).style.display = "none"; });
}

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
  const url = new URL(request.url);
  return json({ email: session.email, profile, profileSaved: url.searchParams.get("profile_saved") === "1", googleKey: process.env.GOOGLE_MAPS_BROWSER_API_KEY || "", view: url.searchParams.get("view") === "profile" ? "profile" : "dashboard" }, { headers: noCacheHeaders() });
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
    return redirect("/provider?view=profile&profile_saved=1", { headers: noCacheHeaders() });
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
  const { email, profile, profileSaved, googleKey, view } = useLoaderData<typeof loader>();
  if (view === "dashboard") return <ProviderDashboard email={email} />;
  const result = useActionData<typeof action>();
  const navigation = useNavigation();
  const saving = navigation.state === "submitting";
  const uploadingLogo = saving && navigation.formData?.get("logo") instanceof File && navigation.formData.get("logo")?.size > 0;
  const field = (name: string, text: string, required = false, type = "text") => <label style={label}>{text}<input name={name} type={type} required={required} defaultValue={profile[name as keyof typeof profile]} style={input} /></label>;
  return <main style={page}><p style={{ color: "#0b5fff", fontWeight: 700 }}>LA COCHERA PLACE · PROVEEDORES</p><h1>Bienvenido a tu panel de proveedor</h1><p><Link to="/provider/products">Gestionar mis productos →</Link></p><p>Tu acceso está activo para <strong>{email}</strong>.</p><section style={profileSection}><h2>Completa tu perfil</h2><p>Gestiona los datos de tu negocio e imagen corporativa.</p><Form method="post" encType="multipart/form-data"><div style={grid}>{field("displayName", "Nombre comercial", true)}{field("legalName", "Razón social")}{field("catalogVendorName", "Nombre para el catálogo")}{field("contactName", "Persona de contacto")}{field("phone", "Teléfono")}{field("whatsapp", "WhatsApp")}<AddressPicker profile={profile} apiKey={googleKey} />{field("addressLine2", "Dirección (complemento)")}{field("websiteUrl", "Web", false, "url")}<label style={label}>Logo<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" disabled={saving} style={input} /><small style={{ fontWeight: 400 }}>PNG, JPG o WebP; hasta 5 MB.</small></label><input name="logoSourceUrl" type="hidden" value={profile.logoSourceUrl} readOnly />{profile.logoSourceUrl ? <img src={profile.logoSourceUrl} alt="Logo actual" width={96} height={96} style={{ objectFit: "contain", border: "1px solid #d9e2ec", borderRadius: 8 }} /> : null}</div><label style={{ ...label, marginTop: 16 }}>Descripción<textarea name="description" defaultValue={profile.description} style={{ ...input, minHeight: 110 }} /></label><input name="openingHours" type="hidden" value={profile.openingHours} readOnly /><ProviderBusinessHours value={profile.businessHours} country={profile.country} disabled={saving} />{profileSaved ? <p style={{ color: "#16803c" }}>Perfil guardado correctamente.</p> : null}{saving ? <p role="status" style={{ color: "#0b5fff" }}>{uploadingLogo ? "Subiendo y procesando el logo en Shopify..." : "Guardando perfil..."}</p> : null}{result?.error ? <p role="alert" style={{ color: "#b42318" }}>{result.error}</p> : null}<button type="submit" disabled={saving} style={{ ...button, opacity: saving ? 0.7 : 1 }}>{uploadingLogo ? "Subiendo logo..." : saving ? "Guardando..." : "Guardar perfil"}</button></Form></section></main>;
}

function ProviderDashboard({ email }: { email: string }) {
  const cards = [["Ventas del mes", "S/ 14,890.00", "+18.2% vs. mes anterior"], ["Pedidos", "142", "+12.7%"], ["Servicios reservados", "68", "+24.1%"], ["Productos activos", "126", "Sin cambios"], ["Tasa de conversion", "3.9%", "+0.8 pp"], ["Saldo pendiente", "S/ 5,240.00", "Por liquidar"]];
  const orders = [["LC-10458", "Carlos Mendez", "Producto", "S/ 320.00", "Pagado"], ["LC-10457", "Repuestos del Norte S.A.", "Producto", "S/ 1,280.00", "En preparacion"], ["LC-10456", "AutoFlotas C.A.", "Servicio", "S/ 450.00", "Reservado"], ["LC-10455", "Maria Torres", "Producto", "S/ 185.00", "Enviado"]];
  return <main style={dashboard}><aside style={sidebar}><div style={brand}>🚗 <strong>La Cochera Place</strong></div><nav style={sideNav}><a href="/provider" style={activeNav}>⌂ Inicio</a><Link to="/provider/products" style={navItem}>◇ Productos</Link><span style={navItem}>⌕ Servicios</span><span style={navItem}>🛒 Pedidos</span><span style={navItem}>▣ Reservas</span><span style={navItem}>♙ Clientes</span><span style={navItem}>□ Inventario</span><span style={navItem}>▥ Analiticas</span><span style={navItem}>☆ Reseñas</span></nav><Link to="/provider?view=profile" style={{ ...navItem, marginTop: "auto" }}>⚙ Configuracion</Link></aside><section style={dashboardContent}><header style={dashboardHeader}><div><h1 style={{ margin: 0 }}>Resumen del proveedor</h1><p style={{ margin: "4px 0", color: "#486581" }}>Panel general para gestionar el catalogo y servicios de tu proveedor.</p><small style={{ color: "#8a6d1d" }}>Datos de demostracion; se sustituiran por metricas reales.</small></div><div style={{ textAlign: "right" }}><strong>{profileName(email)}</strong><br /><small>Proveedor</small></div></header><div style={dateBar}>Este mes (1 - 31 ene, 2025) ▾</div><section style={summaryGrid}>{cards.map(([title, value, note]) => <div key={title} style={summaryCard}><span>{title}</span><strong>{value}</strong><small style={{ color: "#16803c" }}>{note}</small></div>)}</section><section style={dashboardGrid}><ChartCard /><CategoryCard /><CatalogCard /><OrdersCard orders={orders} /><ReservationsCard /><SettlementCard /><LowStockCard /><ListCard title="Productos mas vendidos" rows={[["Llanta 205/55 R16", "42 unidades", "S/ 5,880.00"], ["Bateria 12V 60Ah", "28 unidades", "S/ 4,200.00"], ["Aceite sintetico 5W-30", "24 unidades", "S/ 2,990.00"]]} /><ListCard title="Servicios mas solicitados" rows={[["Lavado premium", "24 reservas", "S/ 2,880.00"], ["Pulido y encerado", "16 reservas", "S/ 4,800.00"], ["Mantenimiento preventivo", "12 reservas", "S/ 3,600.00"]]} /></section></section></main>;
}
function profileName(email: string) { return email.split("@")[0].replace(/[._]/g, " "); }
function ChartCard() { return <section style={{ ...dashCard, gridColumn: "span 2" }}><h2>Tendencia de ventas</h2><strong style={{ fontSize: 28 }}>S/ 14,890.00</strong><span style={{ color: "#16803c", marginLeft: 10 }}>+18.2%</span><div style={chart}><svg viewBox="0 0 600 180" preserveAspectRatio="none" width="100%" height="180"><polyline points="0,150 45,115 90,120 135,92 180,105 225,70 270,110 315,82 360,60 405,85 450,72 495,90 540,45 600,24" fill="none" stroke="#0a8f39" strokeWidth="4"/><polyline points="0,150 45,115 90,120 135,92 180,105 225,70 270,110 315,82 360,60 405,85 450,72 495,90 540,45 600,24 600,180 0,180" fill="rgba(34,197,94,.12)"/></svg></div></section>; }
function CategoryCard() { return <section style={dashCard}><h2>Servicios por categoria</h2><div style={donut}><strong>68<br /><small>Reservas</small></strong></div><p>Lavado y cuidado 38%</p><p>Detalle y estetica 24%</p><p>Taller y mecanica 18%</p></section>; }
function CatalogCard() { return <section style={dashCard}><h2>Estado del catalogo</h2><div style={successBox}><strong>✓ Catalogo publicado</strong><p>Tus productos y servicios estan visibles.</p><Link to="/provider/products" style={dashButton}>Gestionar catalogo</Link></div></section>; }
function OrdersCard({ orders }: { orders: string[][] }) { return <section style={{ ...dashCard, gridColumn: "span 2" }}><h2>Pedidos recientes <span style={seeAll}>Ver todos →</span></h2><table style={dashTable}><thead><tr><th>Pedido</th><th>Cliente</th><th>Tipo</th><th>Total</th><th>Estado</th></tr></thead><tbody>{orders.map((row) => <tr key={row[0]}>{row.map((item, i) => <td key={i}>{item}</td>)}</tr>)}</tbody></table></section>; }
function ReservationsCard() { return <section style={{ ...dashCard, gridColumn: "span 2" }}><h2>Proximas reservas <span style={seeAll}>Ver calendario →</span></h2><p>Hoy, 14:00 · <strong>Lavado premium</strong> <span style={confirmed}>Confirmada</span></p><p>Hoy, 16:30 · <strong>Detailing completo</strong> <span style={confirmed}>Confirmada</span></p><p>Manana, 10:00 · <strong>Cambio de llantas</strong> <span style={confirmed}>Confirmada</span></p><p>Manana, 15:00 · <strong>Pulido y encerado</strong> <span style={pending}>Pendiente</span></p></section>; }
function SettlementCard() { return <section style={dashCard}><h2>Liquidaciones y comisiones</h2><p>Saldo pendiente <strong style={{ float: "right" }}>S/ 5,240.00</strong></p><p>Comision LCP (10%) <strong style={{ float: "right" }}>-S/ 524.00</strong></p><p>Proxima liquidacion <strong style={{ float: "right" }}>7 feb. 2025</strong></p><button style={{ ...dashButton, width: "100%" }}>Ver liquidaciones</button></section>; }
function LowStockCard() { return <section style={dashCard}><h2>Alertas de bajo inventario</h2><p>Llanta 205/55 R16 <strong style={{ float: "right" }}>4 / 12</strong></p><p>Bateria 12V 60Ah <strong style={{ float: "right" }}>5 / 10</strong></p><p>Aceite sintetico 5W-30 <strong style={{ float: "right" }}>6 / 15</strong></p></section>; }
function ListCard({ title, rows }: { title: string; rows: string[][] }) { return <section style={dashCard}><h2>{title}</h2>{rows.map((row) => <p key={row[0]}><strong>{row[0]}</strong><br /><small>{row[1]} <span style={{ float: "right" }}>{row[2]}</span></small></p>)}</section>; }

const page = { maxWidth: 980, margin: "48px auto", padding: "0 24px", fontFamily: "Inter, Arial, sans-serif", color: "#102a43" };
const profileSection = { marginTop: 32, padding: 24, border: "1px solid #d9e2ec", borderRadius: 16 };
const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 };
const label = { display: "grid", gap: 6, fontWeight: 600, fontSize: 14 };
const input = { width: "100%", boxSizing: "border-box" as const, padding: 10, borderRadius: 8, border: "1px solid #9fb3c8", font: "inherit" };
const button = { marginTop: 20, padding: "12px 18px", border: 0, borderRadius: 8, background: "#0b5fff", color: "white", fontWeight: 700 };
const dashboard = { minHeight: "100vh", display: "flex", background: "#f6f8fb", fontFamily: "Inter, Arial, sans-serif", color: "#16202a" };
const sidebar = { width: 205, padding: 20, boxSizing: "border-box" as const, background: "white", borderRight: "1px solid #dce3ea", display: "flex", flexDirection: "column" as const, gap: 20 };
const brand = { display: "flex", gap: 9, alignItems: "center", fontSize: 18, color: "#102a43" };
const sideNav = { display: "grid", gap: 5 };
const navItem = { display: "block", padding: "10px 12px", borderRadius: 8, color: "#202d3a", textDecoration: "none", fontWeight: 600, fontSize: 14 };
const activeNav = { ...navItem, background: "#dff6e6", color: "#14532d" };
const dashboardContent = { flex: 1, padding: 28, minWidth: 0 };
const dashboardHeader = { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" };
const dateBar = { margin: "20px 0", marginLeft: "auto", width: "fit-content", background: "white", border: "1px solid #dce3ea", borderRadius: 9, padding: "10px 14px", fontWeight: 700, fontSize: 14 };
const summaryGrid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12, marginBottom: 18 };
const summaryCard = { display: "grid", gap: 6, background: "white", padding: 17, border: "1px solid #e0e6ec", borderRadius: 11, boxShadow: "0 1px 2px rgba(16,42,67,.04)" };
const dashboardGrid = { display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 14 };
const dashCard = { gridColumn: "span 2", background: "white", border: "1px solid #e0e6ec", borderRadius: 11, padding: 17, boxShadow: "0 1px 2px rgba(16,42,67,.04)", minWidth: 0 };
const chart = { height: 180, marginTop: 10, borderTop: "1px solid #e7edf2", background: "repeating-linear-gradient(to bottom, transparent 0, transparent 35px, #edf2f6 36px)" };
const donut = { width: 140, height: 140, margin: "10px auto", borderRadius: "50%", display: "grid", placeItems: "center", textAlign: "center" as const, background: "radial-gradient(white 0 42%, transparent 43%), conic-gradient(#0a8f39 0 38%, #65c96f 38% 62%, #c9ead0 62% 80%, #e5e7eb 80% 100%)" };
const successBox = { padding: 16, borderRadius: 9, background: "#eaf9ed", color: "#14532d" };
const dashButton = { display: "inline-block", border: "1px solid #16803c", borderRadius: 7, padding: "8px 12px", background: "white", color: "#14532d", fontWeight: 700, textDecoration: "none", cursor: "pointer" };
const dashTable = { width: "100%", borderCollapse: "collapse" as const, fontSize: 13 };
const seeAll = { float: "right" as const, color: "#16803c", fontSize: 13 };
const confirmed = { float: "right" as const, padding: "3px 8px", borderRadius: 999, background: "#dcfce7", color: "#166534", fontSize: 12, fontWeight: 700 };
const pending = { ...confirmed, background: "#fef3c7", color: "#854d0e" };
