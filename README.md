# dsh-qwen-mcp

**All seven Qwen Token Plan Harness-entitlement MCP services, connected in one step.** A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`) plugin that mounts the One Key MCP services bundled with a Qwen Token Plan subscription — enhanced web search, web fetch, code interpreter, vertical search, image generation, TTS, and ASR — as native `mcp__qwen-*` tools, **consuming your plan's free monthly Harness quota instead of pay-as-you-go credits**, with a per-service on/off switch and live status panel.

[![npm version](https://img.shields.io/npm/v/dsh-qwen-mcp.svg)](https://www.npmjs.com/package/dsh-qwen-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![DSH plugin](https://img.shields.io/badge/DSH-plugin-6c5ce7.svg)](https://github.com/deepseek-ai/deepseek-harness)

English | [简体中文](./README.zh-CN.md)

---

## Why this plugin exists

A Qwen Token Plan (Standard / Pro) subscription bundles seven Harness-entitlement MCP services with free monthly quota. Wiring them by hand is genuinely tedious, because the facts are scattered across several documentation pages:

- The services live on **two different hosts** (`maas.qianwenaiapi.com` and `cn-beijing.maas.qianwenaiapi.com`).
- The service names do not follow one convention (`EnhancedSearch`, `WebFetch`, `CodeInterpreter`, `VerticalSearch`, `TextGenerateImage`, `TextGenerateSpeech`, `SpeechGenerateText`).
- They authenticate with the **platform API key (`sk-ws-`)**, not the Token Plan model key (`sk-sp-`) — mixing them up yields nothing but `401`s.

This plugin packages all of that: one install, seven services, correct hosts, correct names, key from the DSH credential store, plus a management panel.

## What it provides

| Entitlement | Service | Tools |
|---|---|---|
| Enhanced web search | `EnhancedSearch` | `mcp__qwen-search__search_pro` |
| Web page parsing | `WebFetch` | `mcp__qwen-web__web_fetch` |
| Code interpreter | `CodeInterpreter` | `mcp__qwen-code__execute_code` |
| Vertical search | `VerticalSearch` | `mcp__qwen-vsearch__poi_search`, `medical_search` |
| Image generation | `TextGenerateImage` | `mcp__qwen-image__bailian_image_gen`, `bailian_image_edit`, `bailian_image_fusion` |
| Text-to-speech | `TextGenerateSpeech` | `mcp__qwen-tts__bailian_tts` |
| Speech recognition | `SpeechGenerateText` | `mcp__qwen-asr__bailian_speech_to_text`, `bailian_multichannel_speech_to_text` |

Seven services, eleven tools. Calls consume the plan's free monthly Harness quota (which does not draw down model Credits); after the free quota is exhausted, usage bills at the plan's discounted rate. See the platform's [Harness benefits](https://platform.qianwenai.com/docs/token-plan/personal/token-plan-harness-benefits) page for the quota table.

## Install

**From the DSH plugin market (recommended).** Open **Plugins → Discover** and search for `dsh-qwen-mcp`, or from the CLI:

```sh
dsh plugin add dsh-qwen-mcp
```

**Then add your API key.** The plugin reads auth from the DSH credential reference `QWEN_MCP_KEY` at runtime and never stores the key itself. Add it once to `~/.dsh/.credentials.yaml`:

```yaml
version: 1
refs:
  QWEN_MCP_KEY: sk-ws-…   # the 平台 API key (pay-as-you-go), NOT the sk-sp- Token Plan key
```

Get the key from the QianWen platform's API Keys page (the `sk-ws-` key in the pay-as-you-go section). DSH picks up credential-file changes automatically.

## The control panel

**Settings → Plugins → “Qwen MCP” tab.**

- **Per-service switch** — turn any of the seven services off; its tools leave the model's tool list immediately, and return on re-enable.
- **Live status badge** — connected / connecting / reconnecting / disabled / failed / waiting-for-credentials, streamed from the MCP manager.
- **Restart button** — rebuild one server's connection with a fresh reconnect budget.

A diagnostics line at the bottom reports the status-stream state, so any connectivity problem shows its cause in place.

## How it works

- The bundle's `cordis.patch.yml` configures the seven services as **managed entries** on DSH's built-in `dsh-mcp-manager` — no custom host code, no background processes. The manager owns connection, reconnection, and status; `enabled` flags are the native per-service switches, persisted through the DSH settings service.
- Auth uses a `${credential:QWEN_MCP_KEY}` template with `expandTemplates`, so the key resolves at runtime from the DSH credential store and is redacted from diagnostics. **No secret ever appears in the plugin config, the repo, or the session log.**
- The browser half (`client.js`) registers the Settings tab. Two DSH client-plugin rules it follows: each consumed Remote namespace must be injected as its own service (`remote`, `remote.mcpManager`, `remote.settings`), and a stream Remote returns a handle that is awaited before iteration.
- Works in the Web GUI and Desktop. Host side is pure configuration; the panel is a lazy-loaded browser module.

## Limitations

- **Subscription required** — the services and free quota come with Token Plan Standard / Pro. Without a subscription, calls authenticate but bill at list price.
- **One key for all seven** — the One Key design authenticates every service with the same platform key; per-service keys are not supported by the platform.
- **No OAuth** — the platform exposes static API keys; there is no sign-in flow to automate.
- **ASR needs public URLs** — `bailian_speech_to_text` accepts audio/video by public HTTPS URL, matching the upstream service contract.

## Compatibility

- DeepSeek Harness `0.2.x` (uses `dsh-mcp-manager` configured entries, `${credential:…}` templates, and the client Remote/module system).
- No dependencies, no build step; the panel module is plain JavaScript served as-is.

## Development

Layout: `cordis.patch.yml` (the seven managed server entries), `client.js` (the Settings tab panel), `index.js` (host half — intentionally trivial), `docs/DETAIL.md` (the plugin detail page), `locale/`, `icon.svg`. Install the checkout as a linked bundle through the plugin manager to iterate.

## Release notes

| Version | Changes |
|---|---|
| 1.0.0 | Initial release. Seven Harness-entitlement MCP services as managed entries on dsh-mcp-manager; per-service enable switches; Settings → Plugins panel with live status, restart, and stream diagnostics; `${credential:QWEN_MCP_KEY}` runtime auth; bilingual documentation. |

## License

[MIT](./LICENSE) © PaysNatal

---

<sub>Not affiliated with Alibaba Cloud or the QianWen platform. “Qwen” and related names belong to their respective owners.</sub>