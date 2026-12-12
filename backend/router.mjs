export default {
  async fetch(request, env, context) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/")) return handleApi(request, env, fetch, context?.accountId);
    if (!["GET","HEAD"].includes(request.method)) return new Response(null, { status: 405 });
    const asset = assets[path === "/" ? "/index.html" : path];
    if (!asset) return new Response("Not found", { status: 404 });
    const [type, content, binary] = asset;
    if (type === "audio/mp4") {
      const size = content.length / 4 * 3 - (content.endsWith("==") ? 2 : Number(content.endsWith("=")));
      const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": String(size), "Cache-Control": "no-cache" };
      const range = request.headers.get("Range");
      let start = 0, end = size - 1, status = 200;
      if (range && request.method === "GET") {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (match && (match[1] || match[2])) {
          start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
          end = match[1] && match[2] ? Math.min(end, Number(match[2])) : end;
          if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
          status = 206;
          headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
          headers["Content-Length"] = String(end - start + 1);
        }
      }
      if (request.method === "HEAD") return new Response(null, { headers });
      const first = Math.floor(start / 3);
      const encoded = content.slice(first * 4, Math.ceil((end + 1) / 3) * 4);
      const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
      return new Response(bytes.subarray(start % 3, start % 3 + end - start + 1), { status, headers });
    }
    const body = request.method === "HEAD" ? null : binary ? Uint8Array.from(atob(content), char => char.charCodeAt(0)) : content;
    return new Response(body, { headers: { "Content-Type": binary ? type : type + "; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" } });
  }
};
