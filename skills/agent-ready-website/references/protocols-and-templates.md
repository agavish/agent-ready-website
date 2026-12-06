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

## 2. ARD Catalog (`/.well-known/ard.json`) & AI Catalog (`/.well-known/ai-catalog.json`)
- Add `<link rel="ard" href="/.well-known/ard.json">` in HTML `<head>`.
- Use `"entries": [...]` (not `"resources"`).
- Every entry in `entries[]` MUST include:
  - `identifier`: a domain-anchored `urn:air` URN (e.g. `urn:air:example.com:mcp:main`), **not** reverse-DNS.
  - `displayName`: human-readable name.
  - `trustManifest`: an **object** with `identity` (a `did:web`, `https`, or `spiffe` URI on the same site), **not** a plain string URL.

```json
{
  "version": "1.0",
  "name": "example.com",
  "description": "Short description of the site and its agent capabilities.",
  "url": "https://example.com",
  "documentation": "https://example.com/developers/",
  "trustManifest": {
    "identity": "https://example.com",
    "privacyPolicy": "https://example.com/privacy/"
  },
  "entries": [
    {
      "identifier": "urn:air:example.com:mcp:main",
      "displayName": "Example MCP Server",
      "type": "mcp",
      "description": "Read-only MCP server.",
      "url": "https://example.com/mcp",
      "card": "https://example.com/.well-known/mcp/server-card.json",
      "auth": "none",
      "trustManifest": { "identity": "https://example.com" }
    },
    {
      "identifier": "urn:air:example.com:openapi:main",
      "displayName": "Example OpenAPI 3.1 Spec",
      "type": "openapi",
      "description": "OpenAPI 3.1 specification for public endpoints.",
      "url": "https://example.com/openapi.json",
      "auth": "none",
      "trustManifest": { "identity": "https://example.com" }
    },
    {
      "identifier": "urn:air:example.com:nlweb:ask",
      "displayName": "Example NLWeb Search",
      "type": "nlweb",
      "description": "NLWeb v0.55 /ask natural-language search endpoint.",
      "url": "https://example.com/ask",
      "auth": "none",
      "trustManifest": { "identity": "https://example.com" }
    }
  ]
}
```

Optionally also publish `/.well-known/ai-catalog.json` with `"specVersion": "1.0"` and a `"trustManifests": [{ "identity": "https://example.com" }]` array.

## 3. RFC 9727 API Catalog (`/.well-known/api-catalog`) + OpenAPI 3.1 (`/openapi.json`)
- Serve `/.well-known/api-catalog` with `Content-Type: application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"` and include `"item": [...]` in `linkset[0]`.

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

### OpenAPI 3.1 & REST API Checklist (`/openapi.json`)
- **100% typed response schemas:** Every documented path (e.g. 5/5) must reference a full `components.schemas.*` object with typed `properties` — avoid bare `{ "type": "object" }`.
- **Cursor pagination:** Accept a `cursor` query/body parameter and return `next_cursor` (string or `null`) + `has_more` (boolean) alongside `results[]`.
- **Versioning & deprecation policy:** Expose versioned routes (e.g. `/v1/ask`), support `X-API-Version` header parameter/response header, and document a deprecation/sunset convention (`Deprecation` / `Sunset` headers) in `info.description`.
- **Rate-limit headers:** Emit both IETF draft headers (`RateLimit: limit=120, remaining=119, reset=60`, `RateLimit-Policy: 120;w=60`) and legacy headers (`X-RateLimit-Limit: 120`, `X-RateLimit-Remaining: 119`, `X-RateLimit-Reset: <epoch>`) on API and MCP responses.
- **Structured JSON 404s:** Return HTTP `404` with `Content-Type: application/json` (`{ "error": "not_found", "message": "...", "docs": "https://example.com/openapi.json" }`) for `/api/*`, `/v1/*`, `/ask/*`, and whenever `Accept: application/json` hits a nonexistent path.

## 4. Schema Feeds (`robots.txt` + `/schemamap.xml`), Agent Skills Digest & Frontmatter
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

In `/.well-known/agent-skills/index.json` (v0.2.0), include `"digest": "sha256:<64-char-hex>"` computed from each `SKILL.md` file. Open all served `.md` twins (`/index.md`, `/about.md`, `/auth.md`, etc.) with YAML frontmatter:
```yaml
---
title: Page Title
description: Concise summary for agents.
canonical: https://example.com/page/
last-updated: 2026-12-06
---
```

## 5. Web Bot Auth (RFC 9421), OAuth Discovery (RFC 9728 + RFC 8414) & WorkOS `auth.md`
Ensure extensionless `/.well-known/*` files are served with `Content-Type: application/json; charset=utf-8` (e.g. via `_headers` or edge config). Never break anonymous read-only access on public `/mcp` or `/ask` endpoints.

### 5a. Web Bot Auth Key Directory (`/.well-known/http-message-signatures-directory`)
Generate an Ed25519 key pair (e.g. `crypto.generateKeyPairSync("ed25519")`), discard the private key if read-only, and publish **only** the public JWK (`kty: "OKP"`, `crv: "Ed25519"`, RFC 7638 thumbprint `kid`, `nbf`, `exp` 1 year out):
```json
{
  "keys": [
    {
      "kty": "OKP",
      "crv": "Ed25519",
      "x": "<base64url-public-key>",
      "kid": "<rfc7638-thumbprint>",
      "use": "sig",
      "alg": "EdDSA",
      "nbf": 1796550000,
      "exp": 1828086000
    }
  ]
}
```

### 5b. RFC 9728 Protected Resource Metadata (`/.well-known/oauth-protected-resource`)
```json
{
  "resource": "https://example.com",
  "resource_name": "example.com Agent Interfaces",
  "authorization_servers": ["https://example.com"],
  "scopes_supported": ["read:docs", "read:api"],
  "bearer_methods_supported": ["header"],
  "resource_documentation": "https://example.com/auth.md"
}
```

### 5c. RFC 8414 Authorization Server Metadata + WorkOS `agent_auth` (`/.well-known/oauth-authorization-server`)
```json
{
  "issuer": "https://example.com",
  "token_endpoint": "https://example.com/api/agent-auth/identity",
  "jwks_uri": "https://example.com/.well-known/http-message-signatures-directory",
  "response_types_supported": ["token"],
  "grant_types_supported": ["urn:ietf:params:oauth:grant-type:jwt-bearer", "client_credentials"],
  "token_endpoint_auth_methods_supported": ["private_key_jwt", "none"],
  "scopes_supported": ["read:docs", "read:api"],
  "service_documentation": "https://example.com/auth.md",
  "agent_auth": {
    "identity_endpoint": "https://example.com/api/agent-auth/identity",
    "claim_endpoint": "https://example.com/api/agent-auth/claim",
    "events_endpoint": "https://example.com/api/agent-auth/events",
    "identity_types_supported": ["service_auth", "id-jag"],
    "identity_assertion": {
      "assertion_types_supported": ["urn:ietf:params:oauth:grant-type:jwt-bearer"]
    },
    "skill": "https://example.com/auth.md"
  }
}
```
- Make `/api/agent-auth/identity`, `/api/agent-auth/claim`, and `/api/agent-auth/events` reachable (`OPTIONS` → `204` CORS, `GET`/`POST` → valid JSON; unauthenticated `claim` → `401` with `WWW-Authenticate: Bearer resource_metadata="https://example.com/.well-known/oauth-protected-resource"`).
- Write `/auth.md` with YAML frontmatter and WorkOS sections: `## Discover`, `## Pick a method`, `## Register`, `## Claim`, `## Exchange`, `## Use the access_token`, `## Errors`, and `## Revocation` — referencing the exact `.well-known/*` paths, `agent_auth`, `service_auth`, `id-jag`, and `WWW-Authenticate`, while clearly noting that public read-only `/mcp` and `/ask` also work without a token.

## 6. WebMCP Registration (`/webmcp.js`)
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

## 7. Markdown Negotiation & Agent-Friendly 404 Rules
- Serve `Content-Type: text/markdown; charset=utf-8` + `Vary: Accept, User-Agent` when:
  1. `Accept` includes `text/markdown` ahead of `text/html` (or without `text/html`), OR
  2. `User-Agent` matches `Claude-User|Perplexity-User|ChatGPT-User` AND `Accept` does **not** include `text/html`.
- Always send `Vary: Accept` on HTML responses for negotiated pages.
- On `404` with `Accept: text/markdown`, keep HTTP status `404` and return a Markdown body (≥20 chars) linking to `/llms.txt` and `/sitemap.xml`.
- On `404` for `/api/*`, `/v1/*`, `/ask/*`, or `Accept: application/json`, keep HTTP status `404` and return structured JSON.

## 8. NLWeb v0.55 `/ask` Contract (and `/v1/ask` Alias)
- Accept `GET /ask?query=...&cursor=...&streaming=true` and `POST /ask` (plus `/v1/ask`) with `{ "query": { "text": "..." }, "cursor": "...", "prefer": { "streaming": true } }`.
- JSON response: `{ "_meta": { "response_type": "answer", "version": "0.55" }, "results": [ ... ], "next_cursor": null, "has_more": false }`.
- Streaming response (`Content-Type: text/event-stream`): emit `event: start`, one `event: result` per hit, and `event: complete`.
- Include `X-API-Version: 1.0`, `RateLimit`, `RateLimit-Policy`, and `X-RateLimit-*` headers.

## 9. Ora Verified Badge (Optional Footer Embed)
```html
<a href="https://ora.ai/scan/example.com" target="_blank" rel="noopener">
  <img src="https://ora.ai/api/badge/example.com" alt="ora agent readiness score" />
</a>
```
If the site enforces a Content-Security-Policy, add `https://ora.ai` to `img-src`.
