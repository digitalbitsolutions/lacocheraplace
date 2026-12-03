import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, Link, useActionData, useLoaderData } from "@remix-run/react";
import { useEffect, useState } from "react";
import { createProviderCatalogProduct, deleteProviderCatalogProduct, getProviderCatalogVendor, listProviderCatalogProducts, requireProviderPortalSession, updateProviderCatalogProduct } from "../models/provider-portal.server";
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
  const offerType = () => { const type = value("offerType"); if (type !== "product" && type !== "service") throw new Error("Selecciona Producto o Servicio."); return type; };
  const media = () => { const files = data.getAll("media").filter((file): file is File => file instanceof File && file.size > 0); if (files.length > 5) throw new Error("Puedes adjuntar un máximo de 5 archivos."); return files; };
  try {
    if (value("intent") === "create") {
      await createProviderCatalogProduct(session.applicationHandle, { title: value("title"), descriptionHtml: value("descriptionHtml"), price: value("price"), offerType: offerType(), media: media() });
      return json({ ok: "Producto creado como borrador." }, { headers: noCacheHeaders() });
    }
    if (value("intent") === "update") {
      const status = value("status");
      if (!["DRAFT", "ACTIVE", "ARCHIVED"].includes(status)) throw new Error("Estado de producto no válido.");
      await updateProviderCatalogProduct(session.applicationHandle, { id: value("id"), title: value("title"), descriptionHtml: value("descriptionHtml"), price: value("price"), status: status as "DRAFT" | "ACTIVE" | "ARCHIVED", offerType: offerType(), media: media() });
      return json({ ok: "Producto actualizado." }, { headers: noCacheHeaders() });
    }
    if (value("intent") === "delete") {
      await deleteProviderCatalogProduct(session.applicationHandle, value("id"));
      return json({ ok: "Producto eliminado permanentemente." }, { headers: noCacheHeaders() });
    }
    throw new Error("Acción de catálogo no válida.");
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "No se pudo actualizar el catálogo." }, { status: 400, headers: noCacheHeaders() });
  }
};

export default function ProviderProducts() {
  const { vendor, products, profileSaved } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const [productPendingDeletion, setProductPendingDeletion] = useState<{ id: string; title: string } | null>(null);
  useEffect(() => {
    if (result && "ok" in result) setProductPendingDeletion(null);
  }, [result]);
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
      <Form method="post" encType="multipart/form-data" style={formStyle}>
        <input type="hidden" name="intent" value="create" />
        <label style={labelStyle}>Título<input name="title" required style={inputStyle} /></label>
        <label style={labelStyle}>Precio (PEN)<input name="price" required inputMode="decimal" placeholder="0.00" style={inputStyle} /></label>
        <label style={labelStyle}>Tipo<select name="offerType" defaultValue="product" style={inputStyle}><option value="product">Producto</option><option value="service">Servicio</option></select></label>
        <label style={labelStyle}>Medios<input name="media" type="file" multiple accept="image/*,video/*" style={inputStyle} /><small>Hasta 5 imágenes o vídeos. Shopify procesa y valida cada archivo.</small></label>
        <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>Descripción<textarea name="descriptionHtml" style={{ ...inputStyle, minHeight: 96 }} /></label>
        <button type="submit" style={buttonStyle}>Crear borrador</button>
      </Form>
    </section>
    <section style={sectionStyle}>
      <h2>Productos existentes ({products.length})</h2>
      {products.length === 0 ? <p>Aún no hay productos asociados a tu catálogo.</p> : products.map((product) => {
        const primaryVariant = product.variants[0];
        return <Form method="post" encType="multipart/form-data" key={product.id} style={{ ...formStyle, ...productStyle }}>
          <input type="hidden" name="intent" value="update" /><input type="hidden" name="id" value={product.id} />
          {product.featuredImageUrl ? <img src={product.featuredImageUrl} alt="" width={88} height={88} style={{ objectFit: "cover", borderRadius: 8 }} /> : null}
          {product.media.length ? <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8, flexWrap: "wrap" }}><strong style={{ width: "100%" }}>Galería ({product.media.length})</strong>{product.media.map((media, index) => <div key={index} style={{ width: 92 }}><div style={{ width: 88, height: 66, border: "1px solid #d9e2ec", borderRadius: 8, overflow: "hidden", display: "grid", placeItems: "center", background: "#f3f6fa" }}>{media.previewUrl ? <img src={media.previewUrl} alt={media.type === "VIDEO" ? "Miniatura de vídeo" : "Imagen de producto"} width={88} height={66} style={{ objectFit: "cover" }} /> : <span>{media.type === "VIDEO" ? "▶ Vídeo" : "Imagen"}</span>}</div><small>{media.type === "VIDEO" ? "Vídeo" : "Imagen"} · {media.status}</small></div>)}</div> : <p style={{ gridColumn: "1 / -1", margin: 0, color: "#486581" }}>Aún no has añadido medios.</p>}
          <label style={labelStyle}>Título<input name="title" required defaultValue={product.title} style={inputStyle} /></label>
          <label style={labelStyle}>Precio principal (PEN)<input name="price" required inputMode="decimal" defaultValue={primaryVariant?.price || "0.00"} style={inputStyle} /></label>
          <label style={labelStyle}>Tipo<select name="offerType" defaultValue={product.offerType} style={inputStyle}><option value="product">Producto</option><option value="service">Servicio</option></select></label>
          <label style={labelStyle}>Estado<select name="status" defaultValue={product.status} style={inputStyle}><option value="DRAFT">Borrador</option><option value="ACTIVE">Activo</option><option value="ARCHIVED">Archivado</option></select></label>
          <label style={labelStyle}>Añadir medios<input name="media" type="file" multiple accept="image/*,video/*" style={inputStyle} /><small>Hasta 5 imágenes o vídeos; se añaden a la galería Shopify.</small></label>
          <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>Descripción<textarea name="descriptionHtml" defaultValue={product.descriptionHtml} style={{ ...inputStyle, minHeight: 96 }} /></label>
          {product.variants.length > 1 ? <p style={{ gridColumn: "1 / -1", margin: 0, color: "#486581" }}>Este producto tiene {product.variants.length} variantes. Esta pantalla actualiza el precio de la variante principal; las demás requieren gestión por el equipo.</p> : null}
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <button type="submit" style={buttonStyle}>Guardar cambios</button>
            <button type="button" onClick={() => setProductPendingDeletion({ id: product.id, title: product.title })} style={deleteButtonStyle}>Eliminar producto</button>
          </div>
        </Form>;
      })}
    </section>
    {productPendingDeletion ? <div role="presentation" style={modalBackdropStyle} onMouseDown={() => setProductPendingDeletion(null)}>
      <section role="dialog" aria-modal="true" aria-labelledby="delete-product-title" style={modalStyle} onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="delete-product-title" style={{ marginTop: 0 }}>&iquest;Eliminar producto?</h2>
        <p>Vas a eliminar permanentemente <strong>{productPendingDeletion.title}</strong>, incluidos sus medios y variantes. Esta acci&oacute;n no se puede deshacer.</p>
        {result && "error" in result ? <p role="alert" style={errorStyle}>{result.error}</p> : null}
        <Form method="post" style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <input type="hidden" name="intent" value="delete" />
          <input type="hidden" name="id" value={productPendingDeletion.id} />
          <button type="button" onClick={() => setProductPendingDeletion(null)} style={cancelButtonStyle}>Cancelar</button>
          <button type="submit" style={deleteButtonStyle}>S&iacute;, eliminar permanentemente</button>
        </Form>
      </section>
    </div> : null}
  </main>;
}

const pageStyle = { maxWidth: 900, margin: "48px auto", padding: "0 24px", fontFamily: "Inter, Arial, sans-serif", color: "#102a43" };
const sectionStyle = { marginTop: 28, padding: 24, border: "1px solid #d9e2ec", borderRadius: 16 };
const formStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 };
const productStyle = { marginTop: 20, paddingTop: 20, borderTop: "1px solid #d9e2ec" };
const labelStyle = { display: "grid", gap: 6, fontWeight: 600, fontSize: 14 };
const inputStyle = { width: "100%", boxSizing: "border-box" as const, padding: 10, borderRadius: 8, border: "1px solid #9fb3c8", font: "inherit" };
const buttonStyle = { width: "fit-content", padding: "12px 18px", border: 0, borderRadius: 8, background: "#0b5fff", color: "white", fontWeight: 700, cursor: "pointer" };
const deleteButtonStyle = { width: "fit-content", padding: "12px 18px", border: "1px solid #b42318", borderRadius: 8, background: "#b42318", color: "white", fontWeight: 700, cursor: "pointer" };
const cancelButtonStyle = { width: "fit-content", padding: "12px 18px", border: "1px solid #486581", borderRadius: 8, background: "white", color: "#102a43", fontWeight: 700, cursor: "pointer" };
const modalBackdropStyle = { position: "fixed" as const, inset: 0, zIndex: 20, display: "grid", placeItems: "center", padding: 24, background: "rgba(16, 42, 67, 0.58)" };
const modalStyle = { width: "min(100%, 520px)", padding: 24, borderRadius: 16, background: "white", boxShadow: "0 20px 56px rgba(0, 0, 0, 0.26)" };
const backLinkStyle = { color: "#0b5fff", fontWeight: 700 };
const successStyle = { padding: 12, borderRadius: 8, background: "#e3f9e5", color: "#16803c" };
const errorStyle = { padding: 12, borderRadius: 8, background: "#ffe3e3", color: "#b42318" };
