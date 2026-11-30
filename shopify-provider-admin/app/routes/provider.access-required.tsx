import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { usesNativeProviderAccounts } from "../models/provider-customer-auth.server";
import { noCacheHeaders } from "../utils/no-cache";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const requested = new URL(request.url).searchParams.get("return_to");
  const returnTo = requested === "/provider/products" ? requested : "/provider";
  return json({ nativeAccounts: usesNativeProviderAccounts(), returnTo }, { headers: noCacheHeaders() });
};

export default function ProviderAccessRequired() {
  const { nativeAccounts, returnTo } = useLoaderData<typeof loader>();
  return (
    <main style={{ maxWidth: 620, margin: "64px auto", padding: "0 24px", fontFamily: "Inter, Arial, sans-serif", color: "#102a43" }}>
      <h1>Acceso de proveedor</h1>
      {nativeAccounts ? (
        <><p>Inicia sesión con la Customer Account de Shopify autorizada para tu proveedor.</p><p><a href={`/provider/login?return_to=${encodeURIComponent(returnTo)}`}>Iniciar sesión como proveedor</a></p></>
      ) : null}
      {!nativeAccounts ? <p>Usa el enlace seguro enviado a tu correo tras la aprobación de tu solicitud.</p> : null}
    </main>
  );
}
