import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { Form } from "@remix-run/react";
import {
  beginProviderPortalSession,
  isProviderPortalInviteUsable,
} from "../models/provider-portal.server";
import { noCacheHeaders } from "../utils/no-cache";

export const loader = async ({ params }: LoaderFunctionArgs) => {
  const token = params.token;
  if (!token) throw new Response("Invitación no encontrada.", { status: 404, headers: noCacheHeaders() });

  // A GET must not consume the link: email security scanners and previews
  // often fetch it before the intended recipient clicks it.
  if (!(await isProviderPortalInviteUsable(token))) {
    throw new Response("Esta invitación no es válida o ha vencido.", { status: 410, headers: noCacheHeaders() });
  }

  return json({}, { headers: noCacheHeaders() });
};

export const action = async ({ params }: ActionFunctionArgs) => {
  const token = params.token;
  if (!token) throw new Response("Invitación no encontrada.", { status: 404, headers: noCacheHeaders() });

  const cookie = await beginProviderPortalSession(token);
  if (!cookie) {
    throw new Response("Esta invitación no es válida o ha vencido.", { status: 410, headers: noCacheHeaders() });
  }

  return redirect("/provider", { headers: noCacheHeaders({ "Set-Cookie": cookie }) });
};

export default function ProviderAccessConfirmation() {
  return (
    <main style={{ maxWidth: 620, margin: "64px auto", padding: "0 24px", fontFamily: "Inter, Arial, sans-serif", color: "#102a43" }}>
      <p style={{ color: "#0b5fff", fontWeight: 700 }}>LA COCHERA PLACE · PROVEEDORES</p>
      <h1>Activa tu panel de proveedor</h1>
      <p>Confirma que quieres activar el acceso seguro a tu panel.</p>
      <Form method="post">
        <button type="submit" style={{ marginTop: 12, padding: "12px 18px", border: 0, borderRadius: 8, background: "#0b5fff", color: "white", fontWeight: 700, cursor: "pointer" }}>
          Continuar al panel
        </button>
      </Form>
    </main>
  );
}
