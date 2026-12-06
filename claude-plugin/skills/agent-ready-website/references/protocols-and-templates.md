# Agent-Ready Website: Protocol Schemas & Reference Templates

## 1. MCP Server Card (`/.well-known/mcp/server-card.json` and `<mcp>/server-card`)
- Must include `$schema`, reverse-DNS `name`, `title`, `description` (≤100 chars), `version`, `icons[].src`, and `remotes[].url`.
- Do **not** include a `tools[]` array in the server card (tools are discovered via `tools/list`).

```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  "name": "com.example/mcp",
  "title": "Example MCP Server",
  "description": "Concise <=100-char description of what agents can query or do.",
  "version": "1.0.0",
  "websiteUrl": "https://example.com/developers/",
  "icons": [{ "src": "https://example.com/favicon.svg", "mimeType": "image/svg+xml" }],
  "remotes": [{ "type": "streamable-http", "url": "https://example.com/mcp" }],
  "authentication": { "required": false }
}
```

## 2. ARD Catalog (`/.well-known/ard.json`)
Also add `<link rel="ard" href="/.well-known/ard.json">` in HTML `<head>`. Use `"entries": [...]` (not `"resources"`).

```json
{
  "version": "1.0",
  "name": "example.com",
  "description": "Short description of the site and its agent capabilities.",
  "url": "https://example.com",
  "documentation": "https://example.com/developers/",
  "entries": [
    { "id": "mcp", "type": "mcp", "name": "MCP Server", "description": "Read-only MCP server.", "url": "https://example.com/mcp", "card": "https://example.com/.well-known/mcp/server-card.json", "auth": "none" },
    { "id": "openapi", "type": "openapi", "name": "OpenAPI Spec", "description": "OpenAPI 3.1 spec.", "url": "https://example.com/openapi.json", "auth": "none" },
    { "id": "nlweb", "type": "nlweb", "name": "NLWeb Search", "description": "NLWeb v0.55 /ask endpoint.", "url": "https://example.com/ask", "auth": "none" }
  ]
}
```

## 3. RFC 9727 API Catalog (`/.well-known/api-catalog`) + `/openapi.json`
Serve `/.well-known/api-catalog` with `Content-Type: application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"` and include `"item": [...]` in `linkset[0]`, plus publish a valid OpenAPI 3.1 spec at `/openapi.json` and return JSON 404 errors on `/api/*` invalid paths.

```json
{
  "linkset": [
    {
      "anchor": "https://example.com/.well-known/api-catalog",
      "item": [
        { "href": "https://example.com/openapi.json", "type": "application/openapi+json" },
        { "href": "https://example.com/mcp", "type": "application/json" }
      ]
    }
  ]
}
```

## 4. Schema Feeds (`robots.txt` + `/schemamap.xml`) & Agent Skills Digest
In `robots.txt`:
```text
User-agent: *
Allow: /
Sitemap: https://example.com/sitemap.xml
schemamap: https://example.com/schemamap.xml
```

In `/schemamap.xml` (use spec-defined `structuredData/schema.org` for `<sf:contentType>`):
```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:sf="http://schema.org/schemas/schemafeed/0.1">
  <url>
    <loc>https://example.com/</loc>
    <sf:contentType>structuredData/schema.org</sf:contentType>
  </url>
</urlset>
```

In `/.well-known/agent-skills/index.json` (v0.2.0), include `"digest": "sha256:<64-char-hex>"` computed from each `SKILL.md` file, and open served `.md` twins (`/index.md`, `/about.md`, etc.) with a YAML frontmatter block (`title`, `description`, `canonical`, `last-updated`).

## 5. WebMCP Registration (`/webmcp.js`)
Always prefer `document.modelContext.registerTool()` with `navigator.modelContext` only as a trailing fallback:

```javascript
(function () {
  var mc = (typeof document !== "undefined" && document.modelContext)
    || (typeof navigator !== "undefined" && navigator.modelContext);
  if (!mc || typeof mc.registerTool !== "function") return;

  mc.registerTool({
    name: "search_site",
    description: "Search documentation and pages on example.com and return ranked links with Markdown URLs.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Natural-language search query." }
      },
      required: ["query"]
    },
    annotations: { readOnlyHint: true },
    execute: async function (args) {
      var res = await fetch("/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: { text: String(args.query || "") } })
      });
      return await res.json();
    }
  });
})();
```

## 6. Markdown Negotiation & Agent-Friendly 404 Rules
- Serve `Content-Type: text/markdown; charset=utf-8` + `Vary: Accept, User-Agent` when:
  1. `Accept` includes `text/markdown` ahead of `text/html` (or without `text/html`), OR
  2. `User-Agent` matches `Claude-User|Perplexity-User|ChatGPT-User` AND `Accept` does **not** include `text/html`.
- Always send `Vary: Accept` on HTML responses for negotiated pages.
- On `404` with `Accept: text/markdown`, keep HTTP status `404` and return a Markdown body (≥20 chars) linking to `/llms.txt` and `/sitemap.xml`.

## 7. NLWeb v0.55 `/ask` Contract
- Accept `GET /ask?query=...&streaming=true` and `POST /ask` with `{ "query": { "text": "..." }, "prefer": { "streaming": true } }`.
- JSON response: `{ "_meta": { "response_type": "answer", "version": "0.55" }, "results": [ ... ] }`.
- Streaming response (`Content-Type: text/event-stream`): emit `event: start`, one `event: result` per hit, and `event: complete`.
