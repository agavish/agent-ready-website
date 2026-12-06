---
name: agent-ready-website
description: >-
  Audits and upgrades any website to be 100% agent-ready across Discovery, Access,
  and Usability (MCP, WebMCP, llms.txt, Markdown content negotiation, NLWeb /ask,
  A2A/ARD/.well-known manifests, JSON-LD, and trust/developer pages), verified against
  Ora's Agent Readiness Checker (ora.ai) and automated endpoint probes. Use when the
  user asks to make a website agent-ready, improve its Ora or Cloudflare agent-readiness
  score, or add llms.txt, MCP, WebMCP, or NLWeb support.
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
- **Ship directly on-site:** WebMCP, `.well-known/*` manifests, Markdown content negotiation + Markdown 404s, modular `llms.txt`, NLWeb `/ask`, JSON-LD completeness, trust anchor pages (`/about/`, `/contact/`, `/privacy/`), `/developers/` portal + sandbox, and MCP schema upgrades.
- **Never fake or break open access:** If the site's MCP/API is intentionally public and read-only, do **not** return `401` on `/mcp` or fake an OAuth server just to game auth checks — instead document zero-auth access clearly in `/auth.md`.
- **External publishing requires explicit approval:** Official MCP Registry (`registry.modelcontextprotocol.io`), Smithery, `skills.sh`, npm/PyPI CLI/SDK packages, or public GitHub repos with `AGENTS.md` / `plugin.json`.

### 3. Implement the 6 Agent-Readiness Pillars
Load [protocols-and-templates.md](./references/protocols-and-templates.md) for exact schemas, headers, and code templates.

1. **Discovery & `.well-known` Manifests**
   - `/.well-known/mcp/server-card.json` (and `<mcp-url>/server-card` if MCP exists): `$schema`, reverse-DNS `name`, `title`, `description` (≤100 chars), `version`, `icons[].src`, `remotes[].url`, no `tools[]`.
   - `/.well-known/ard.json` + `<link rel="ard" href="/.well-known/ard.json">` in HTML `<head>`.
   - `/.well-known/agent-card.json` (A2A capability card).
   - `/.well-known/agent-skills/index.json` (v0.2.0) + `SKILL.md` files.
   - `/.well-known/api-catalog` served with `Content-Type: application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"`.
   - `robots.txt` allowing AI crawlers/agents + `Sitemap:` + `schemamap: https://<domain>/schemamap.xml`.

2. **Markdown-First Access & Content Negotiation**
   - Root `/llms.txt` with a concrete `## When to use <site>` section, plus modular section-level `llms.txt` files (e.g., `/docs/llms.txt`, `/lab/llms.txt`) linked from root.
   - Static `/index.md`, `/agents.md`, `/auth.md`, and `.md` twins for every major content page.
   - Edge middleware serving `Content-Type: text/markdown; charset=utf-8` + `Vary: Accept`:
     - When `Accept: text/markdown` is preferred over `text/html`.
     - When `Claude-User`, `Perplexity-User`, or `ChatGPT-User` sends `Accept: */*` (never override explicit `Accept: text/html`).
     - On `404` when `Accept: text/markdown` is sent: keep HTTP `404` status and return a helpful Markdown error linking to `/llms.txt` and `/sitemap.xml`.
   - Always include `Vary: Accept` on HTML responses for negotiated pages.

3. **WebMCP (In-Page Browser Agent Tools)**
   - Load a small deferred `/webmcp.js` script that registers real, read-only page tools via `document.modelContext.registerTool()` (with `navigator.modelContext` only as a trailing fallback).
   - Give every tool a typed `inputSchema`, clear description, and `annotations: { readOnlyHint: true }` where appropriate.

4. **NLWeb `/ask` Search Endpoint**
   - Expose `GET`/`POST /ask` conforming to NLWeb v0.55 (`query.text` → `{ _meta: { response_type: "answer", version: "0.55" }, results: [...] }`).
   - Support optional SSE streaming (`prefer.streaming: true` → `Content-Type: text/event-stream` with `start`, `result`, `complete` events).

5. **MCP Server Quality (If Applicable)**
   - Streamable HTTP transport, `serverInfo` with name/title/version, and helpful `instructions` on `initialize`.
   - Every tool description ≥80 chars stating **when to use** and **what it returns**.
   - 100% of `inputSchema.properties` carry `description` + explicit `required` arrays.
   - Declare `outputSchema` and return matching `structuredContent` alongside text content.
   - Set accurate `annotations` (`readOnlyHint`, `destructiveHint`).

6. **Structured Metadata, Developer Portal & Trust Anchors**
   - JSON-LD `@graph` with complete `ProfilePage` / `WebSite` (`description`, `sameAs`), `Person` / `Organization` (`sameAs` authority links, `contactPoint`, `address`).
   - Real `/developers/` portal documenting MCP, APIs, discovery files, and a live zero-key sandbox if applicable.
   - Real `/about/`, `/contact/`, and `/privacy/` pages (≥500 chars each, with `.md` twins and listed in `sitemap.xml`).

### 4. Verify Locally, Deploy (With Approval), & Rescan
1. Run syntax checks on all JS/JSON/XML files and run the site's build/test commands.
2. Never push or deploy to production without explicit user approval.
3. Once deployed, verify live endpoints with:
   ```bash
   node ./scripts/audit-agent-ready.mjs https://<domain>
   ```
4. Re-run Ora's live scan (`https://ora.ai/scan/<domain>?rescan=1`) via the `browser` subagent and report the exact before/after score and any remaining external-only items.
