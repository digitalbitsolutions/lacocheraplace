import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  // Shopify Admin opens the application URL with its embedded context. Keep
  // every parameter intact so /app can complete Shopify's native auth flow.
  if (url.searchParams.has("shop")) {
    return redirect(`/app?${url.searchParams.toString()}`);
  }

  // A direct visit belongs to the provider portal. Its loader will either
  // render the editable profile for an authorized Customer Account or send an
  // unauthenticated visitor to the native Shopify Customer Accounts login.
  return redirect("/provider", {
    headers: {
      "Cache-Control": "no-store, private, max-age=0",
      Pragma: "no-cache",
    },
  });
};

export default function IndexRoute() {
  return null;
}
