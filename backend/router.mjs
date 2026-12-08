export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/")) return handleApi(request, env);
    if (!["GET","HEAD"].includes(request.method)) return new Response(null, { status: 405 });
    const asset = assets[path === "/" ? "/index.html" : path];
    if (!asset) return new Response("Not found", { status: 404 });
    const [type, content, binary] = asset;
    const body = request.method === "HEAD" ? null : binary ? Uint8Array.from(atob(content), char => char.charCodeAt(0)) : content;
    return new Response(body, { headers: { "Content-Type": binary ? type : type + "; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" } });
  }
};
