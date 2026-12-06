# agent-ready-website

A cross-platform **Agent Skill** and **zero-dependency audit CLI** that audits and upgrades any website to be genuinely agent-ready across **Discovery**, **Access**, and **Usability** — verified against [Ora's Agent Readiness Checker](https://ora.ai/) and live endpoint probes.

Built by [Adam Gavish](https://gavish.ai) (reference live implementation: [gavish.ai](https://gavish.ai/developers/)).

---

## What It Covers

1. **Discovery & `.well-known` Manifests:** MCP server card (`/.well-known/mcp/server-card.json`), ARD catalog (`/.well-known/ard.json` with `urn:air:` `identifier`, `displayName`, and object `trustManifest`), AI Catalog (`/.well-known/ai-catalog.json`), A2A Agent Card (`/.well-known/agent-card.json`), Agent Skills Index v0.2.0 (`/.well-known/agent-skills/index.json` with `sha256:` digests), RFC 9727 API Catalog (`/.well-known/api-catalog` with `item[]`), and Schema Feeds (`robots.txt` `schemamap:` + `/schemamap.xml` with `structuredData/schema.org`).
2. **Markdown-First Access & Content Negotiation:** `Accept: text/markdown` + `Vary: Accept`, Bot-UA Markdown for `Claude-User` / `Perplexity-User` / `ChatGPT-User` on `Accept: */*`, agent-friendly Markdown & structured JSON 404s, YAML frontmatter on `.md` twins, and modular `llms.txt` with a concrete *"When to use"* guide.
3. **Web Bot Auth (RFC 9421), OAuth Discovery (RFC 9728 + RFC 8414) & WorkOS `auth.md`:** Ed25519 JWK directory (`/.well-known/http-message-signatures-directory`), `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server` with WorkOS `agent_auth` endpoints, and a full `/auth.md` guide — without breaking anonymous read-only access.
4. **WebMCP & NLWeb v0.55 `/ask`:** In-page read-only tool registration via `document.modelContext.registerTool()` (with `navigator.modelContext` trailing fallback), plus `/ask` & `/v1/ask` supporting cursor pagination (`cursor`/`next_cursor`) and SSE streaming (`prefer.streaming: true`).
5. **OpenAPI 3.1, REST Best Practices & MCP Server Quality:** Valid `/openapi.json` (100% typed schemas, cursor pagination, `/v1/` versioning + `Deprecation`/`Sunset` policy, IETF `RateLimit`/`RateLimit-Policy` + `X-RateLimit-*` headers), plus MCP typed `inputSchema`, ≥80-char tool descriptions, and `outputSchema` + `structuredContent`.
6. **Structured Metadata, Developer Portal & Trust Anchors:** Complete JSON-LD (`ProfilePage` / `WebSite`, `Person`, `Organization`), `/developers/` portal with zero-key sandbox, `/about/`, `/contact/`, `/privacy/` trust anchors, and optional Ora verified badge embed.

---

## Install

### Universal (`skills.sh` — works with Claude Code, Codex, Gemini CLI, Cursor, Windsurf, Antigravity)
```bash
npx skills add agavish/agent-ready-website
```

### Gemini CLI & Google Antigravity
```bash
gemini extensions install https://github.com/agavish/agent-ready-website
```

### Claude Code Marketplace
```bash
/plugin marketplace add agavish/agent-ready-website
/plugin install agent-ready-website@agavish-skills
```

### OpenAI Codex
Copy `skills/agent-ready-website` into `.codex/skills/agent-ready-website` (or install via `npx skills add agavish/agent-ready-website`), then invoke `$agent-ready-website`.

---

## Standalone Endpoint Audit Script

Run the bundled zero-dependency Node.js probe against any live or local URL:

```bash
node skills/agent-ready-website/scripts/audit-agent-ready.mjs https://gavish.ai
```

Checks `robots.txt` (`Sitemap` + `schemamap`), `llms.txt`, `/index.md` frontmatter, `Accept: text/markdown` + `Vary: Accept`, Markdown & JSON 404s, all `.well-known/*` manifests (MCP server card, ARD `entries[].identifier` + `trustManifest`, A2A, Agent Skills, RFC 9727 `api-catalog`, Web Bot Auth Ed25519 directory, OAuth RFC 9728/8414), `/openapi.json`, NLWeb `/ask` (JSON + SSE + `X-RateLimit-Limit` / `RateLimit`), and MCP `tools/list` (`outputSchema` coverage + rate-limit headers).

---

## License

MIT — views and tools are my own.
