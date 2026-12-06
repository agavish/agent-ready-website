# agent-ready-website

A cross-platform **Agent Skill** and **zero-dependency audit CLI** that audits and upgrades any website to be genuinely agent-ready across **Discovery**, **Access**, and **Usability** — verified against [Ora's Agent Readiness Checker](https://ora.ai/) and live endpoint probes.

Built by [Adam Gavish](https://gavish.ai) (reference live implementation: [gavish.ai](https://gavish.ai/developers/)).

---

## What It Covers

1. **Discovery & `.well-known` Manifests:** MCP server card (`/.well-known/mcp/server-card.json`), ARD catalog (`/.well-known/ard.json`), A2A Agent Card (`/.well-known/agent-card.json`), Agent Skills Index v0.2.0 (`/.well-known/agent-skills/index.json` with `sha256:` digests), RFC 9727 API Catalog (`/.well-known/api-catalog`), and Schema Feeds (`robots.txt` `schemamap:` + `/schemamap.xml`).
2. **Markdown-First Access & Content Negotiation:** `Accept: text/markdown` + `Vary: Accept`, Bot-UA Markdown for `Claude-User` / `Perplexity-User` / `ChatGPT-User` on `Accept: */*`, agent-friendly Markdown & JSON 404s, YAML frontmatter on `.md` twins, and modular `llms.txt` with a concrete *"When to use"* guide.
3. **WebMCP (In-Page Browser Agent Tools):** Read-only tool registration via `document.modelContext.registerTool()` (with `navigator.modelContext` trailing fallback).
4. **NLWeb v0.55 `/ask`:** Natural-language site search supporting both JSON and SSE streaming (`prefer.streaming: true`).
5. **OpenAPI 3.1 & MCP Server Quality:** Valid `/openapi.json`, typed `inputSchema` with 100% parameter descriptions, ≥80-char tool descriptions, and `outputSchema` + `structuredContent`.
6. **Structured Metadata, Developer Portal & Trust Anchors:** Complete JSON-LD (`ProfilePage` / `WebSite`, `Person`, `Organization`), `/developers/` portal with zero-key sandbox, and `/about/`, `/contact/`, `/privacy/` trust anchors.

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

Checks `robots.txt` (`Sitemap` + `schemamap`), `llms.txt`, `/index.md`, `Accept: text/markdown` + `Vary: Accept`, Markdown 404s, all 5 `.well-known/*` manifests, NLWeb `/ask` (JSON + SSE), and MCP `tools/list` (`outputSchema` coverage).

---

## License

MIT — views and tools are my own.
