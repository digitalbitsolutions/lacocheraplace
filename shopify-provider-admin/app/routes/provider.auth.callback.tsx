import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { completeProviderCustomerLogin } from "../models/provider-customer-auth.server";
import { noCacheHeaders } from "../utils/no-cache";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const login = await completeProviderCustomerLogin(request);
  const headers = noCacheHeaders();
  headers.append("Set-Cookie", login.sessionCookie);
  return redirect(login.returnTo, { headers });
};

export default function ProviderCustomerCallback() {
  return null;
}
