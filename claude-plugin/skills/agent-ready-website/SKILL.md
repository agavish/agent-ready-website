---
name: agent-ready-website
description: >-
  Audits and upgrades any website to be 100% agent-ready across Discovery, Access,
  and Usability (MCP, WebMCP, llms.txt, Markdown content negotiation, NLWeb /ask,
  OpenAPI 3.1, A2A/ARD/.well-known manifests, JSON-LD, and trust/developer pages),
  verified against Ora's Agent Readiness Checker (ora.ai). Use when the user asks
  to make a website agent-ready, improve its Ora or Cloudflare agent-readiness score,
  or add llms.txt, MCP, WebMCP, or NLWeb support.
---

# Agent-Ready Website Runbook

Make any website genuinely discoverable, readable, and operable by AI agents without breaking human UX or faking protocols.

## Workflow

### 1. Baseline Audit (Before Editing Anything)
- If the site is live, check its current score on Ora's Agent Readiness Checker (`https://ora.ai/scan/<domain>?rescan=1` and `https://ora.ai/score/<domain>`) to capture the exact baseline across **Discovery**, **Access**, **Usability**, and **Payments**, plus every failing or partial check.
- Probe the live endpoints directly using HTTP requests (`robots.txt`, `sitemap.xml`, `llms.txt`, `Accept: text/markdown`, `/.well-known/*`, `/openapi.json`, `/ask`, and `/mcp`).
- Inspect the repository's hosting platform (Cloudflare Pages, Netlify, Vercel, Next.js, or static HTML) to see where middleware, headers, and static `.well-known/` files belong.

### 2. Separate Genuine Improvements From Non-Applicable Checks
Present a short scope summary before editing if any tradeoff exists:
- **Ship directly on-site:** WebMCP, `.well-known/*` manifests, OpenAPI 3.1 (`/openapi.json`), Markdown content negotiation + Markdown/JSON 404s, modular `llms.txt`, NLWeb `/ask`, JSON-LD completeness, trust anchor pages (`/about/`, `/contact/`, `/privacy/`), `/developers/` portal + sandbox, and MCP schema upgrades.
- **Never fake or break open access:** If the site's MCP/API is intentionally public and read-only, do **not** return `401` on `/mcp` or fake an OAuth server just to game auth checks — instead document zero-auth access clearly in `/auth.md`.
- **External publishing requires explicit approval:** Official MCP Registry (`registry.modelcontextprotocol.io`), Smithery, `skills.sh`, npm/PyPI CLI/SDK packages, or centralized directories.

### 3. Implement the 6 Agent-Readiness Pillars
Read [protocols-and-templates.md](./references/protocols-and-templates.md) for exact schemas, headers, and reference snippets.

1. **Discovery & `.well-known` Manifests**
   - `/.well-known/mcp/server-card.json` (and `<mcp-url>/server-card` if MCP exists): `$schema`, reverse-DNS `name`, `title`, `description` (≤100 chars), `version`, `icons[].src`, `remotes[].url`, no `tools[]`.
   - `/.well-known/ard.json` using `"entries": [...]` (each with `id`, `type`, `name`, `description`, `url`, `auth`) + `<link rel="ard" href="/.well-known/ard.json">` in HTML `<head>`.
   - `/.well-known/agent-card.json` (A2A capability card).
   - `/.well-known/agent-skills/index.json` (v0.2.0) with `"digest": "sha256:<64-char-hex>"` computed from each `SKILL.md`.
   - `/.well-known/api-catalog` served with `Content-Type: application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"` including `"item": [...]` in `linkset[0]`.
   - `robots.txt` allowing AI crawlers/agents + `Sitemap:` + `schemamap: https://<domain>/schemamap.xml` (using `<sf:contentType>structuredData/schema.org</sf:contentType>`).

2. **Markdown-First Access & Content Negotiation**
   - Root `/llms.txt` with a concrete `## When to use <site>` section, plus modular section-level `llms.txt` files linked from root.
   - Static `/index.md`, `/about.md`, `/agents.md`, `/auth.md`, and `.md` twins for major pages, each opening with YAML frontmatter (`title`, `description`, `canonical`, `last-updated`).
   - Edge middleware serving `Content-Type: text/markdown; charset=utf-8` + `Vary: Accept`:
     - When `Accept: text/markdown` is preferred over `text/html`.
     - When `Claude-User`, `Perplexity-User`, or `ChatGPT-User` sends `Accept: */*` (never override explicit `Accept: text/html`).
     - On `404` when `Accept: text/markdown` is sent: keep HTTP `404` status and return a helpful Markdown error linking to `/llms.txt` and `/sitemap.xml`.
     - On `404` for `/api/*` or `Accept: application/json`: return structured JSON `404`.
   - Always include `Vary: Accept` on HTML responses for negotiated pages.

3. **WebMCP (In-Page Browser Agent Tools)**
   - Load a small deferred `/webmcp.js` script registering real, read-only page tools via `document.modelContext.registerTool()` (with `navigator.modelContext` only as a trailing fallback).
   - Give every tool a typed `inputSchema`, clear description, and `annotations: { readOnlyHint: true }` where appropriate.

4. **NLWeb `/ask` Search & OpenAPI 3.1 (`/openapi.json`)**
   - Expose `GET`/`POST /ask` conforming to NLWeb v0.55 (`query.text` returning `_meta` + `results[]`) with optional SSE streaming (`prefer.streaming: true`).
   - Publish a valid OpenAPI 3.1 specification at `/openapi.json` documenting public read-only endpoints with typed schemas and `operationId`s.

5. **MCP Server Quality (If Applicable)**
   - Streamable HTTP transport, `serverInfo` with name/title/version, and helpful `instructions` on `initialize`.
   - Every tool description ≥80 chars stating **when to use** and **what it returns**.
   - 100% of `inputSchema.properties` carry `description` + explicit `required` arrays.
   - Declare `outputSchema` and return matching `structuredContent` alongside text content.
   - Set accurate `annotations` (`readOnlyHint`, `destructiveHint`).

6. **Structured Metadata, Developer Portal & Trust Anchors**
   - JSON-LD `@graph` with complete `ProfilePage` / `WebSite` (`description`, `sameAs`), `Person` / `Organization` (`sameAs` authority links, `contactPoint`, `address`).
   - Real `/developers/` portal documenting MCP, OpenAPI, discovery files, and a live zero-key sandbox if applicable.
   - Real `/about/`, `/contact/`, and `/privacy/` pages (≥500 chars each, with `.md` twins and listed in `sitemap.xml`).

### 4. Verify Locally, Deploy (With Approval), & Rescan
1. Validate all JSON, XML, and JavaScript files and run the project's build/test suite.
2. Never deploy or push to production without explicit user approval.
3. Once deployed, verify all endpoints live (HTTP status, `Content-Type`, `Vary: Accept`, JSON/SSE/MCP responses) and re-run Ora's live scan (`https://ora.ai/scan/<domain>?rescan=1`) to report the exact before/after score.
