#!/usr/bin/env node
// Automated Agent-Readiness Audit Script
// Usage: node audit-agent-ready.mjs https://example.com

const base = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("Usage: node audit-agent-ready.mjs https://example.com");
  process.exit(2);
}

const results = [];
async function check(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
  } catch (err) {
    results.push({ name, ok: false, detail: err.message });
  }
}

async function req(path, opts = {}) {
  const res = await fetch(base + path, { redirect: "follow", ...opts });
  const text = await res.text();
  return { status: res.status, headers: res.headers, text };
}

await check("robots.txt + sitemap + schemamap", async () => {
  const r = await req("/robots.txt");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const hasSitemap = /sitemap:/i.test(r.text);
  const hasSchema = /schemamap:/i.test(r.text);
  if (!hasSitemap || !hasSchema) throw new Error(`sitemap=${hasSitemap}, schemamap=${hasSchema}`);
  return "200 OK (Sitemap + schemamap present)";
});

await check("llms.txt", async () => {
  const r = await req("/llms.txt");
  if (r.status !== 200 || r.text.length < 100) throw new Error(`HTTP ${r.status}, len=${r.text.length}`);
  return `200 OK (${r.text.length} chars)`;
});

await check("Markdown homepage (/index.md + frontmatter)", async () => {
  const r = await req("/index.md");
  if (r.status !== 200 || !/^#\s+/m.test(r.text)) throw new Error(`HTTP ${r.status}, missing H1`);
  const hasFm = r.text.startsWith("---\n");
  return `200 OK (${r.headers.get("content-type")}, frontmatter=${hasFm})`;
});

await check("Accept: text/markdown negotiation + Vary: Accept", async () => {
  const r = await req("/", { headers: { accept: "text/markdown" } });
  const ct = r.headers.get("content-type") || "";
  const vary = r.headers.get("vary") || "";
  if (r.status !== 200 || !ct.includes("text/markdown")) throw new Error(`HTTP ${r.status}, ct=${ct}`);
  if (!/accept/i.test(vary)) throw new Error(`missing Vary: Accept (got "${vary}")`);
  return `200 OK (ct=${ct}, vary=${vary})`;
});

await check("Agent-friendly Markdown 404", async () => {
  const r = await req("/__agent-ready-404-probe", { headers: { accept: "text/markdown" } });
  const ct = r.headers.get("content-type") || "";
  if (r.status !== 404 || !ct.includes("text/markdown") || r.text.length < 20) {
    throw new Error(`HTTP ${r.status}, ct=${ct}, len=${r.text.length}`);
  }
  return `404 Markdown OK (${r.text.length} chars)`;
});

await check("Structured JSON 404 (/api/* + Accept: application/json)", async () => {
  const r = await req("/api/__agent-ready-404-probe", { headers: { accept: "application/json" } });
  const ct = r.headers.get("content-type") || "";
  if (r.status !== 404 || !ct.includes("application/json")) {
    throw new Error(`HTTP ${r.status}, ct=${ct}`);
  }
  JSON.parse(r.text);
  return `404 JSON OK (${ct})`;
});

await check("/.well-known/mcp/server-card.json", async () => {
  const r = await req("/.well-known/mcp/server-card.json");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  if (!j.name || !j.remotes?.length) throw new Error("missing name or remotes[]");
  if (j.tools) throw new Error("server-card should not embed tools[]");
  return `200 OK (${j.name})`;
});

await check("/.well-known/ard.json (urn:air identifier + trustManifest)", async () => {
  const r = await req("/.well-known/ard.json");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  if (!Array.isArray(j.entries) || !j.entries.length) throw new Error("missing entries[]");
  const withId = j.entries.filter((e) => /^urn:air:/.test(e.identifier || "") && e.displayName).length;
  if (withId !== j.entries.length) throw new Error(`${withId}/${j.entries.length} entries have urn:air identifier+displayName`);
  const withTrustObj = j.entries.filter((e) => e.trustManifest && typeof e.trustManifest === "object" && e.trustManifest.identity).length;
  if (withTrustObj !== j.entries.length) throw new Error(`${withTrustObj}/${j.entries.length} entries have trustManifest.identity`);
  return `200 OK (${j.entries.length} urn:air entries, trustManifest.identity=${withTrustObj}/${j.entries.length})`;
});

await check("/.well-known/ai-catalog.json", async () => {
  const r = await req("/.well-known/ai-catalog.json");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  if (!j.specVersion || !Array.isArray(j.trustManifests) || !j.trustManifests.length) {
    throw new Error("missing specVersion or trustManifests[]");
  }
  return `200 OK (specVersion=${j.specVersion}, trustManifests=${j.trustManifests.length})`;
});

for (const path of [
  "/.well-known/agent-card.json",
  "/.well-known/agent-skills/index.json",
  "/.well-known/api-catalog",
]) {
  await check(path, async () => {
    const r = await req(path);
    if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
    const j = JSON.parse(r.text);
    if (path.endsWith("api-catalog") && !j.linkset?.[0]?.item?.length) {
      throw new Error("missing linkset[0].item[]");
    }
    return `200 valid JSON (${r.headers.get("content-type")})`;
  });
}

await check("/openapi.json (OpenAPI 3.1)", async () => {
  const r = await req("/openapi.json");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  const paths = Object.keys(j.paths || {});
  if (!String(j.openapi || "").startsWith("3.") || !paths.length) {
    throw new Error(`openapi=${j.openapi}, paths=${paths.length}`);
  }
  return `200 OK (OpenAPI ${j.openapi}, ${paths.length} paths)`;
});

await check("/.well-known/http-message-signatures-directory (Web Bot Auth)", async () => {
  const r = await req("/.well-known/http-message-signatures-directory");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  const ed = (j.keys || []).find((k) => k.kty === "OKP" && k.crv === "Ed25519" && k.x);
  if (!ed) throw new Error("missing Ed25519 OKP public JWK in keys[]");
  return `200 OK (Ed25519 kid=${ed.kid || "none"})`;
});

await check("/.well-known/oauth-protected-resource (RFC 9728)", async () => {
  const r = await req("/.well-known/oauth-protected-resource");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  if (!j.resource || !Array.isArray(j.authorization_servers)) {
    throw new Error("missing resource or authorization_servers[]");
  }
  return `200 OK (resource=${j.resource})`;
});

await check("/.well-known/oauth-authorization-server (RFC 8414 + agent_auth)", async () => {
  const r = await req("/.well-known/oauth-authorization-server");
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  if (!j.issuer || !j.jwks_uri) throw new Error("missing issuer or jwks_uri");
  return `200 OK (issuer=${j.issuer}, agent_auth=${Boolean(j.agent_auth)})`;
});

await check("NLWeb /ask (JSON + SSE + X-RateLimit-Limit)", async () => {
  const r1 = await req("/ask", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: { text: "overview" } }),
  });
  if (r1.status !== 200) throw new Error(`JSON HTTP ${r1.status}`);
  const j = JSON.parse(r1.text);
  if (!j._meta || !Array.isArray(j.results)) throw new Error("missing _meta or results[]");
  const rl = r1.headers.get("x-ratelimit-limit") || r1.headers.get("ratelimit");
  if (!rl) throw new Error("missing X-RateLimit-Limit / RateLimit header");

  const r2 = await req("/ask", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: { text: "overview" }, prefer: { streaming: true } }),
  });
  const ct = r2.headers.get("content-type") || "";
  if (r2.status !== 200 || !ct.includes("text/event-stream")) throw new Error(`SSE HTTP ${r2.status}, ct=${ct}`);
  return `JSON (${j.results.length} results, rateLimit=${rl}) + SSE OK`;
});

await check("MCP /mcp (tools/list + outputSchema + X-RateLimit-Limit)", async () => {
  const r = await req("/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const j = JSON.parse(r.text);
  const tools = j.result?.tools || [];
  if (!tools.length) throw new Error("0 tools");
  const withOut = tools.filter((t) => t.outputSchema).length;
  const rl = r.headers.get("x-ratelimit-limit") || r.headers.get("ratelimit");
  if (!rl) throw new Error("missing X-RateLimit-Limit / RateLimit header");
  return `${tools.length} tools (${withOut}/${tools.length} with outputSchema, rateLimit=${rl})`;
});

let passed = 0;
for (const r of results) {
  if (r.ok) passed++;
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name} — ${r.detail}`);
}
console.log(`\nSummary: ${passed}/${results.length} checks passed for ${base}`);
process.exit(passed === results.length ? 0 : 1);
