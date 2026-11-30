import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { beginProviderCustomerLogin } from "../models/provider-customer-auth.server";
import { noCacheHeaders } from "../utils/no-cache";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const login = await beginProviderCustomerLogin(new URL(request.url).searchParams.get("return_to"));
  // This response sets the short-lived PKCE transaction cookie. It must never
  // be cached: a cached redirect could replay an older route from before
  // Customer Accounts was enabled, or lose the cookie altogether.
  return redirect(login.location, {
    headers: noCacheHeaders({ "Set-Cookie": login.cookie }),
  });
};

export default function ProviderLogin() {
  return null;
}
