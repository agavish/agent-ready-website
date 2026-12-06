---
name: agent-ready-website
description: >-
  Audits and upgrades any website to be 100% agent-ready across Discovery, Access,
  and Usability (MCP, WebMCP, llms.txt, Markdown content negotiation, NLWeb /ask,
  OpenAPI 3.1, Web Bot Auth RFC 9421, OAuth RFC 9728/8414 + WorkOS auth.md,
  A2A/ARD/.well-known manifests, JSON-LD, and trust/developer pages), verified against
  Ora's Agent Readiness Checker (ora.ai) and automated endpoint probes. Use when the
  user asks to make a website agent-ready, improve its Ora or Cloudflare agent-readiness
  score, or add llms.txt, MCP, WebMCP, OpenAPI, or NLWeb support.
---

# Agent-Ready Website Runbook

Make any website genuinely discoverable, readable, and operable by AI agents without breaking human UX or faking protocols.

## Workflow

### 1. Baseline Audit (Before Editing Anything)
- If the site is live, run Ora's Agent Readiness Checker (`https://ora.ai/scan/<domain>?rescan=1` → `https://ora.ai/score/<domain>`) via the `browser` subagent to capture the exact baseline score across **Discovery**, **Access**, **Usability**, and **Payments**, plus every failing/partial check.
- Run the bundled probe script against the live or local URL:
  ```bash
  node ./scripts/audit-agent-ready.mjs https://<domain>
  ```
- Inspect the repo's hosting platform (Cloudflare Pages Functions, Netlify, Vercel, Next.js, static HTML) to see where middleware, headers, and static `.well-known/` files belong.

### 2. Separate Genuine Improvements From Non-Applicable Checks
Present a short scope summary before editing if any tradeoff exists:
- **Ship directly on-site:** WebMCP, `.well-known/*` manifests (MCP server card, ARD, AI Catalog, A2A, Agent Skills v0.2.0, RFC 9727 API Catalog, Web Bot Auth RFC 9421, OAuth RFC 9728/8414), OpenAPI 3.1 (`/openapi.json`), Markdown content negotiation + Markdown/JSON 404s, modular `llms.txt`, NLWeb `/ask` + `/v1/ask`, WorkOS `/auth.md`, JSON-LD completeness, trust anchor pages (`/about/`, `/contact/`, `/privacy/`), `/developers/` portal + sandbox, and MCP schema upgrades.
- **Never fake or break open access:** If the site's MCP/API is intentionally public and read-only, do **not** return `401` on `/mcp` or `/ask` — keep public endpoints directly usable without a token while publishing standards-compliant discovery metadata (`oauth-protected-resource`, `oauth-authorization-server`, `http-message-signatures-directory`, and `/auth.md`) for agent clients that expect them.
- **External publishing requires explicit approval:** Official MCP Registry (`registry.modelcontextprotocol.io`), Smithery, `skills.sh`, npm/PyPI CLI/SDK packages, ChatGPT Apps directory, or public GitHub repos with `AGENTS.md` / `plugin.json`.

### 3. Implement the 6 Agent-Readiness Pillars
Load [protocols-and-templates.md](./references/protocols-and-templates.md) for exact schemas, headers, and code templates.

1. **Discovery & `.well-known` Manifests**
   - `/.well-known/mcp/server-card.json` (and `<mcp-url>/server-card` if MCP exists): `$schema`, reverse-DNS `name`, `title`, `description` (≤100 chars), `version`, `icons[].src`, `remotes[].url`, no `tools[]`.
   - `/.well-known/ard.json` + `<link rel="ard" href="/.well-known/ard.json">` in HTML `<head>`: every entry in `entries[]` MUST have a domain-anchored `urn:air` `identifier` (e.g. `urn:air:<domain>:mcp:main`), `displayName`, and `trustManifest: { "identity": "https://<domain>" }` (object, not string).
   - `/.well-known/ai-catalog.json`: `"specVersion": "1.0"` with `trustManifests` array.
   - `/.well-known/agent-card.json` (A2A capability card).
   - `/.well-known/agent-skills/index.json` (v0.2.0) with `"digest": "sha256:<64-char-hex>"` computed from each `SKILL.md`.
   - `/.well-known/api-catalog` served with `Content-Type: application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"` including `"item": [...]` in `linkset[0]`.
   - `robots.txt` allowing AI crawlers/agents + `Sitemap:` + `schemamap: https://<domain>/schemamap.xml` (using `<sf:contentType>structuredData/schema.org</sf:contentType>`).

2. **Markdown-First Access & Content Negotiation**
   - Root `/llms.txt` with a concrete `## When to use <site>` section, plus modular section-level `llms.txt` files (e.g., `/docs/llms.txt`, `/lab/llms.txt`) linked from root.
   - Static `/index.md`, `/about.md`, `/agents.md`, `/auth.md`, and `.md` twins for major pages, each opening with YAML frontmatter (`title`, `description`, `canonical`, `last-updated`).
   - Edge middleware serving `Content-Type: text/markdown; charset=utf-8` + `Vary: Accept`:
     - When `Accept: text/markdown` is preferred over `text/html`.
     - When `Claude-User`, `Perplexity-User`, or `ChatGPT-User` sends `Accept: */*` (never override explicit `Accept: text/html`).
     - On `404` when `Accept: text/markdown` is sent: keep HTTP `404` status and return a helpful Markdown error linking to `/llms.txt` and `/sitemap.xml`.
     - On `404` for `/api/*`, `/v1/*`, `/ask/*`, or `Accept: application/json`: return structured JSON `404`.
   - Always include `Vary: Accept` on HTML responses for negotiated pages.

3. **Web Bot Auth (RFC 9421), OAuth Discovery (RFC 9728 + RFC 8414) & WorkOS `auth.md`**
   - `/.well-known/http-message-signatures-directory`: Ed25519 public JWK (`kty: "OKP"`, `crv: "Ed25519"`, `x`, `kid`, `use: "sig"`, `alg: "EdDSA"`, `nbf`, `exp` 1 year out; discard private key for read-only sites).
   - `/.well-known/oauth-protected-resource` (RFC 9728) and `/.well-known/oauth-authorization-server` (RFC 8414 + WorkOS `agent_auth` block with `identity_endpoint`, `claim_endpoint`, `events_endpoint`, `identity_types_supported: ["service_auth", "id-jag"]`, `identity_assertion`, `skill`).
   - Serve extensionless `/.well-known/*` files with `Content-Type: application/json; charset=utf-8`.
   - Implement reachable `agent_auth` endpoints (`OPTIONS` 204 CORS, `GET`/`POST`, `401` with `WWW-Authenticate: Bearer resource_metadata="..."` on unauthenticated `claim`) without gating public `/mcp` or `/ask`.
   - Publish `/auth.md` with YAML frontmatter and full WorkOS structure (`Discover`, `Pick a method`, `Register`, `Claim`, `Exchange`, `Use the access_token`, `Errors`, `Revocation`).

4. **WebMCP, NLWeb `/ask` & OpenAPI 3.1 (`/openapi.json`)**
   - Load a small deferred `/webmcp.js` script registering real, read-only page tools via `document.modelContext.registerTool()` (with `navigator.modelContext` only as a trailing fallback), typed `inputSchema`, and `annotations: { readOnlyHint: true }`.
   - Expose `GET`/`POST /ask` (and versioned `/v1/ask`) conforming to NLWeb v0.55 (`query.text` → `{ _meta: { response_type: "answer", version: "0.55" }, results: [...], next_cursor, has_more }`) with cursor pagination and optional SSE streaming (`prefer.streaming: true`).
   - Publish `/openapi.json` (OpenAPI 3.1) with 100% typed response schemas (no bare `type: "object"`), cursor pagination (`cursor`/`next_cursor`), `/v1/` versioning + `X-API-Version` header + documented `Deprecation`/`Sunset` (RFC 8594) policy, and emit both IETF `RateLimit`/`RateLimit-Policy` and `X-RateLimit-Limit`/`Remaining`/`Reset` headers on API & MCP responses.

5. **MCP Server Quality (If Applicable)**
   - Streamable HTTP transport, `serverInfo` with name/title/version, and helpful `instructions` on `initialize`.
   - Every tool description ≥80 chars stating **when to use** and **what it returns**.
   - 100% of `inputSchema.properties` carry `description` + explicit `required` arrays.
   - Declare `outputSchema` and return matching `structuredContent` alongside text content.
   - Set accurate `annotations` (`readOnlyHint`, `destructiveHint`).

6. **Structured Metadata, Developer Portal & Trust Anchors**
   - JSON-LD `@graph` with complete `ProfilePage` / `WebSite` (`description`, `sameAs`), `Person` / `Organization` (`sameAs` authority links, `contactPoint`, `address`).
   - Real `/developers/` portal documenting MCP, OpenAPI, versioning/deprecation policy, discovery files, and a live zero-key sandbox if applicable.
   - Real `/about/`, `/contact/`, and `/privacy/` pages (≥500 chars each, with `.md` twins and listed in `sitemap.xml`).
   - Optionally embed the Ora verified badge in the footer (adding `https://ora.ai` to CSP `img-src` if applicable).

### 4. Verify Locally, Deploy (With Approval), & Rescan
1. Run syntax checks on all JS/JSON/XML files and run the site's build/test commands.
2. Never push or deploy to production without explicit user approval.
3. Once deployed, verify live endpoints with:
   ```bash
   node ./scripts/audit-agent-ready.mjs https://<domain>
   ```
4. Re-run Ora's live scan (`https://ora.ai/scan/<domain>?rescan=1`) via the `browser` subagent and report the exact before/after score and any remaining external-only items.
