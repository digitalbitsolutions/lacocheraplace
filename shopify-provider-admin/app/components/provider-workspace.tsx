import type { CSSProperties, ReactNode } from "react";
import { Link } from "@remix-run/react";

type NavigationItem = { label: string; href?: string; icon: string; active?: boolean };
if (typeof document !== "undefined" && !(window as Window & { providerSettingsLink?: boolean }).providerSettingsLink) {
  (window as Window & { providerSettingsLink?: boolean }).providerSettingsLink = true;
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : event.target instanceof Node ? event.target.parentElement : null;
    const link = target?.closest('a[href="/provider?view=profile"]');
    if (link) { event.preventDefault(); window.location.assign("/provider/settings"); }
  });
}
export function ProviderWorkspace({ vendor, active, children, actions }: { vendor: string; active: string; children: ReactNode; actions?: ReactNode }) {
  const items: NavigationItem[] = [
    { label: "Inicio", href: "/provider", icon: "⌂" },
    { label: "Productos", href: "/provider/products", icon: "◇" },
    { label: "Servicios", href: "/provider/services", icon: "♢" },
    { label: "Reservas", icon: "▦" },
    { label: "Clientes (B2B)", icon: "♟" }, { label: "Inventario", href: "/provider/inventory", icon: "▧" },
    { label: "Analíticas", href: "/provider/analytics", icon: "▥" }, { label: "Reseñas", icon: "☆" },
  ].map((item) => ({ ...item, active: item.label === active }));
  return <main style={shell}><header style={topbar}><strong style={{ fontSize: 20 }}>🚗 La Cochera Place <small style={{ fontWeight: 400 }}>· Portal del Proveedor</small></strong><div style={searchBar}>⌕　Buscar en La Cochera Place... <span>Ctrl K</span></div><span>◉　?　│　<span style={avatar}>TP</span> {vendor}</span></header><aside style={sidebar}>{items.map((item) => item.href ? <Link key={item.label} to={item.href} style={item.active ? activeNav : nav}>{item.icon}　{item.label}</Link> : <span key={item.label} style={nav}>{item.icon}　{item.label}</span>)}<Link to="/provider?view=profile" style={{ ...nav, marginTop: "auto" }}>⚙　Configuración</Link></aside><section style={content}><header style={pageHeader}>{children}{actions}</header></section></main>;
}
export function MetricCard({ title, value, note, tone = "green" }: { title: string; value: string | number; note?: string; tone?: "green" | "amber" | "red" | "neutral" }) { return <section style={metricCard}><span>{title}</span><strong style={{ fontSize: 29 }}>{value}</strong><small style={{ color: tones[tone] }}>{note || "— Sin cambios"}</small></section>; }
export function StatusPill({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "amber" | "red" | "gray" }) { const palette = { green: ["#dcfce7", "#167b20"], amber: ["#fff0bf", "#946200"], red: ["#ffe2e2", "#b42318"], gray: ["#edf0f4", "#454b54"] }[tone]; return <span style={{ padding: "5px 10px", borderRadius: 999, background: palette[0], color: palette[1], fontWeight: 700, fontSize: 13 }}>{children}</span>; }
export function DashboardCard({ title, children }: { title: string; children: ReactNode }) { return <section style={card}><h2 style={{ margin: 0, fontSize: 18 }}>{title}</h2>{children}</section>; }

const shell: CSSProperties = { minHeight: "100vh", paddingTop: 58, background: "#f5f7fa", fontFamily: "Inter,Arial,sans-serif", color: "#16191d" };
const topbar: CSSProperties = { position: "fixed", zIndex: 3, top: 0, left: 0, right: 0, height: 58, padding: "0 26px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "linear-gradient(100deg,#171d27,#252e3d)", color: "#fff" };
const searchBar: CSSProperties = { width: "38%", padding: "10px 14px", border: "1px solid #6d7480", borderRadius: 10, background: "#363e4b", color: "#edf2f7", display: "flex", justifyContent: "space-between" };
const avatar: CSSProperties = { display: "inline-grid", placeItems: "center", width: 30, height: 30, borderRadius: "50%", background: "#7856c5" };
const sidebar: CSSProperties = { position: "fixed", zIndex: 2, top: 58, bottom: 0, left: 0, width: 218, padding: 14, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 4, background: "#fff", borderRight: "1px solid #dce3ea" };
const nav: CSSProperties = { display: "block", padding: "10px 12px", borderRadius: 8, color: "#202d3a", fontWeight: 600, fontSize: 14, textDecoration: "none" };
const activeNav: CSSProperties = { ...nav, background: "#dff6e6", color: "#14532d" };
const content: CSSProperties = { marginLeft: 218, padding: "24px 24px 48px", minWidth: 0 };
const pageHeader: CSSProperties = { display: "block" };
const metricCard: CSSProperties = { display: "grid", gap: 6, minHeight: 72, padding: 17, border: "1px solid #d9e2ec", borderRadius: 12, background: "#fff", color: "#26323e" };
const card: CSSProperties = { padding: 16, border: "1px solid #d9e2ec", borderRadius: 14, background: "#fff" };
const tones = { green: "#16803c", amber: "#b77900", red: "#d92d20", neutral: "#486581" };
