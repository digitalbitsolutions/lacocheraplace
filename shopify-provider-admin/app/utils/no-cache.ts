export function noCacheHeaders(init?: HeadersInit) {
  const headers = new Headers(init);
  headers.set("Cache-Control", "no-store, private, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("X-Accel-Expires", "0");
  return headers;
}
