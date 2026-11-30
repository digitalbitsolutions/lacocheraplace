import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, Link, useActionData, useLoaderData } from "@remix-run/react";
import { createProviderCatalogProduct, getProviderCatalogVendor, listProviderCatalogProducts, requireProviderPortalSession, updateProviderCatalogProduct } from "../models/provider-portal.server";
import { requireProviderCustomerSession, usesNativeProviderAccounts } from "../models/provider-customer-auth.server";
import { noCacheHeaders } from "../utils/no-cache";

async function requireProviderIdentity(request: Request) {
  return usesNativeProviderAccounts() ? requireProviderCustomerSession(request) : requireProviderPortalSession(request);
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const session = await requireProviderIdentity(request);
  const [vendor, products] = await Promise.all([getProviderCatalogVendor(session.applicationHandle), listProviderCatalogProducts(session.applicationHandle)]);
  const profileSaved = new URL(request.url).searchParams.get("profile_saved") === "1";
  return json({ vendor, products, profileSaved }, { headers: noCacheHeaders() });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const session = await requireProviderIdentity(request);
  const data = await request.formData();
  const value = (key: string) => String(data.get(key) || "").trim();
  try {
    if (value("intent") === "create") {
      await createProviderCatalogProduct(session.applicationHandle, { title: value("title"), descriptionHtml: value("descriptionHtml"), price: value("price") });
      return json({ ok: "Producto creado como borrador." }, { headers: noCacheHeaders() });
    }
    if (value("intent") === "update") {
      const status = value("status");
      if (!["DRAFT", "ACTIVE", "ARCHIVED"].includes(status)) throw new Error("Estado de producto no válido.");
      await updateProviderCatalogProduct(session.applicationHandle, { id: value("id"), title: value("title"), descriptionHtml: value("descriptionHtml"), price: value("price"), status: status as "DRAFT" | "ACTIVE" | "ARCHIVED" });
      return json({ ok: "Producto actualizado." }, { headers: noCacheHeaders() });
    }
    throw new Error("Acción de catálogo no válida.");
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "No se pudo actualizar el catálogo." }, { status: 400, headers: noCacheHeaders() });
  }
};

export default function ProviderProducts() {
  const { vendor, products, profileSaved } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  return <main style={pageStyle}>
    <p style={{ color: "#0b5fff", fontWeight: 700 }}>LA COCHERA PLACE · PROVEEDORES</p>
    <Link to="/provider" style={backLinkStyle}>← Volver al perfil</Link>
    <h1>Mis productos</h1>
    <p>Gestionas exclusivamente el catálogo de <strong>{vendor}</strong>. Los productos nuevos se crean como borrador.</p>
    {profileSaved ? <p style={successStyle}>Perfil guardado correctamente. Ya puedes gestionar tus productos.</p> : null}
    {result && "ok" in result ? <p style={successStyle}>{result.ok}</p> : null}
    {result && "error" in result ? <p style={errorStyle}>{result.error}</p> : null}
    <section style={sectionStyle}>
      <h2>Añadir producto</h2>
      <Form method="post" style={formStyle}>
        <input type="hidden" name="intent" value="create" />
        <label style={labelStyle}>Título<input name="title" required style={inputStyle} /></label>
        <label style={labelStyle}>Precio (PEN)<input name="price" required inputMode="decimal" placeholder="0.00" style={inputStyle} /></label>
        <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>Descripción<textarea name="descriptionHtml" style={{ ...inputStyle, minHeight: 96 }} /></label>
        <button type="submit" style={buttonStyle}>Crear borrador</button>
      </Form>
    </section>
    <section style={sectionStyle}>
      <h2>Productos existentes ({products.length})</h2>
      {products.length === 0 ? <p>Aún no hay productos asociados a tu catálogo.</p> : products.map((product) => {
        const primaryVariant = product.variants[0];
        return <Form method="post" key={product.id} style={{ ...formStyle, ...productStyle }}>
          <input type="hidden" name="intent" value="update" /><input type="hidden" name="id" value={product.id} />
          {product.featuredImageUrl ? <img src={product.featuredImageUrl} alt="" width={88} height={88} style={{ objectFit: "cover", borderRadius: 8 }} /> : null}
          <label style={labelStyle}>Título<input name="title" required defaultValue={product.title} style={inputStyle} /></label>
          <label style={labelStyle}>Precio principal (PEN)<input name="price" required inputMode="decimal" defaultValue={primaryVariant?.price || "0.00"} style={inputStyle} /></label>
          <label style={labelStyle}>Estado<select name="status" defaultValue={product.status} style={inputStyle}><option value="DRAFT">Borrador</option><option value="ACTIVE">Activo</option><option value="ARCHIVED">Archivado</option></select></label>
          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>Descripción<textarea name="descriptionHtml" defaultValue={product.descriptionHtml} style={{ ...inputStyle, minHeight: 96 }} /></label>
          {product.variants.length > 1 ? <p style={{ gridColumn: "1 / -1", margin: 0, color: "#486581" }}>Este producto tiene {product.variants.length} variantes. Esta pantalla actualiza el precio de la variante principal; las demás requieren gestión por el equipo.</p> : null}
          <button type="submit" style={buttonStyle}>Guardar cambios</button>
        </Form>;
      })}
    </section>
  </main>;
}

const pageStyle = { maxWidth: 900, margin: "48px auto", padding: "0 24px", fontFamily: "Inter, Arial, sans-serif", color: "#102a43" };
const sectionStyle = { marginTop: 28, padding: 24, border: "1px solid #d9e2ec", borderRadius: 16 };
const formStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 };
const productStyle = { marginTop: 20, paddingTop: 20, borderTop: "1px solid #d9e2ec" };
const labelStyle = { display: "grid", gap: 6, fontWeight: 600, fontSize: 14 };
const inputStyle = { width: "100%", boxSizing: "border-box" as const, padding: 10, borderRadius: 8, border: "1px solid #9fb3c8", font: "inherit" };
const buttonStyle = { width: "fit-content", padding: "12px 18px", border: 0, borderRadius: 8, background: "#0b5fff", color: "white", fontWeight: 700, cursor: "pointer" };
const backLinkStyle = { color: "#0b5fff", fontWeight: 700 };
const successStyle = { padding: 12, borderRadius: 8, background: "#e3f9e5", color: "#16803c" };
const errorStyle = { padding: 12, borderRadius: 8, background: "#ffe3e3", color: "#b42318" };
