export const loader = () =>
  new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "Content-Type": "application/json; charset=utf-8",
    },
  });
