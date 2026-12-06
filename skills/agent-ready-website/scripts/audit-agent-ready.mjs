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

await check("Markdown homepage (/index.md)", async () => {
  const r = await req("/index.md");
  if (r.status !== 200 || !/^#\s+/m.test(r.text)) throw new Error(`HTTP ${r.status}, missing H1`);
  return `200 OK (${r.headers.get("content-type")})`;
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

for (const path of [
  "/.well-known/mcp/server-card.json",
  "/.well-known/ard.json",
  "/.well-known/agent-card.json",
  "/.well-known/agent-skills/index.json",
  "/.well-known/api-catalog",
]) {
  await check(path, async () => {
    const r = await req(path);
    if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
    JSON.parse(r.text);
    return `200 valid JSON (${r.headers.get("content-type")})`;
  });
}

await check("NLWeb /ask (JSON + SSE)", async () => {
  const r1 = await req("/ask", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: { text: "overview" } }),
  });
  if (r1.status !== 200) throw new Error(`JSON HTTP ${r1.status}`);
  const j = JSON.parse(r1.text);
  if (!j._meta || !Array.isArray(j.results)) throw new Error("missing _meta or results[]");

  const r2 = await req("/ask", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: { text: "overview" }, prefer: { streaming: true } }),
  });
  const ct = r2.headers.get("content-type") || "";
  if (r2.status !== 200 || !ct.includes("text/event-stream")) throw new Error(`SSE HTTP ${r2.status}, ct=${ct}`);
  return `JSON (${j.results.length} results) + SSE OK`;
});

await check("MCP /mcp (initialize + tools/list)", async () => {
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
  return `${tools.length} tools (${withOut}/${tools.length} with outputSchema)`;
});

let passed = 0;
for (const r of results) {
  if (r.ok) passed++;
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name} — ${r.detail}`);
}
console.log(`\nSummary: ${passed}/${results.length} checks passed for ${base}`);
process.exit(passed === results.length ? 0 : 1);
