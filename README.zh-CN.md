# dsh-qwen-mcp

**一步接全 7 个千问 Token Plan Harness 权益 MCP 服务 + 决策模型。** 这是一个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（`dsh`）插件：把 Token Plan 订阅附赠的 One Key MCP 服务——联网搜索增强版、网页解析、代码解释器、垂类搜索、图像生成、语音合成、语音识别——挂载为原生 `mcp__qwen-*` 工具，**消耗套餐每月免费 Harness 权益额度、不占用 Credits**；并把 `decision-model-preview` 决策模型注册为原生 `qwen_decide` 工具；提供平台钥匙填写卡片与逐服务开关、实时状态面板。服务连接期间，插件还会注入一段动态系统提示词，让模型优先使用千问工具而非内置 `web_search` / `web_fetch`。

[![npm version](https://img.shields.io/npm/v/dsh-qwen-mcp.svg)](https://www.npmjs.com/package/dsh-qwen-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![DSH plugin](https://img.shields.io/badge/DSH-plugin-6c5ce7.svg)](https://github.com/deepseek-ai/deepseek-harness)
[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)

[English](./README.md) | 简体中文

---

## 为什么需要这个插件

千问 Token Plan（标准版 / Pro）附赠 7 个带每月免费额度的 Harness 权益 MCP 服务，但手工接入相当繁琐——相关事实散落在好几页文档里：

- 7 个服务分在**两个不同主机**（`maas.qianwenaiapi.com` 和 `cn-beijing.maas.qianwenaiapi.com`）；
- 服务命名不统一（`EnhancedSearch`、`WebFetch`、`CodeInterpreter`、`VerticalSearch`、`TextGenerateImage`、`TextGenerateSpeech`、`SpeechGenerateText`）；
- 鉴权用的是**平台 API Key（`sk-ws-`）**，而不是 Token Plan 模型 Key（`sk-sp-`）——拿错钥匙只会得到一堆 `401`。

本插件把这些全部打包：一次安装、7 个服务、主机正确、命名正确、密钥来自 DSH 凭据库，外加一个管理面板。

### 千问工具接入现状（如实说明）

有必要说清楚现在已经有什么，因为千问的能力是经由**两条互不覆盖的独立路径**到达 Agent 的，而且接入体验参差不齐：

- **千问技能包**（[`QianWen-AI/qianwen-ai`](https://github.com/QianWen-AI/qianwen-ai)）提供一条命令安装一组 Agent Skills。它**确实在维护**，但节奏较慢，而且它的若干 open issue 都在反映内容已跟不上 Token Plan 平台的变化——模型目录过时、配额/权限指引有误、不支持却仍写在文档里的模型、以及缺失的 ASR 技能。关键在于：它**完全不覆盖** Harness 权益 MCP 服务。
- **Harness 权益 MCP 服务**（本插件挂载的这 7 个，外加决策模型）**没有安装器，也没有在维护的接入工具**。官方指引是一堆按工具、按能力拆分的手动片段——这个客户端给一段 Slash Command、那个给一个 skill 文件、再一个给一段裸 `curl`——分散在不同的文档页里。你得自己把这些接线拼起来、分清主机/命名/钥匙，并在平台变化时自行维护。

所以本插件填补的空缺是真实存在的：目前**没有一个统一的、在维护的、一站式**方式把 Token Plan 的 MCP 权益接进 Agent。本插件就是想成为这样一个方案——由社区维护，并非千问官方项目。

## 提供什么

| 权益 | 服务 | 工具 |
|---|---|---|
| 联网搜索增强版 | `EnhancedSearch` | `mcp__qwen-search__search_pro` |
| 网页解析 | `WebFetch` | `mcp__qwen-web__web_fetch` |
| 代码解释器 | `CodeInterpreter` | `mcp__qwen-code__execute_code` |
| 垂类搜索 | `VerticalSearch` | `mcp__qwen-vsearch__poi_search`、`medical_search` |
| 图像生成 | `TextGenerateImage` | `mcp__qwen-image__bailian_image_gen`、`bailian_image_edit`、`bailian_image_fusion` |
| 语音合成 | `TextGenerateSpeech` | `mcp__qwen-tts__bailian_tts` |
| 语音识别 | `SpeechGenerateText` | `mcp__qwen-asr__bailian_speech_to_text`、`bailian_multichannel_speech_to_text` |

7 个服务、11 个工具。调用消耗套餐每月免费 Harness 权益额度（不占用模型 Credits）；免费额度用尽后按套餐折扣价计费。额度表见平台 [Harness 权益](https://platform.qianwenai.com/docs/token-plan/personal/token-plan-harness-benefits) 页面。

## 决策模型（`qwen_decide`）

`decision-model-preview` 是 Token Plan 的决策模型，专做结构化判断——分类、审核、路由、阈值判定。它对 `state`（待判内容）回答类型化问题（`choice` 选选项 / `score` 按等级打分 / `noul` 返回 0-1 概率），直接返回 `choice`、`probabilities`、`confidence`，不生成自然语言。本插件把它注册为原生 `qwen_decide` 工具（带类型化 schema），模型像调普通工具一样调用，不用 shell 拼 curl。

注意两点与 7 个 MCP 服务不同：决策模型是**直连 Token Plan API、不是 MCP**；它**按模型 Credits 计费**（无免费 Harness 权益，官方文档注明仅支持个人版）。鉴权用 Token Plan Key（`sk-sp-`，凭据引用 `QWEN_TOKEN_PLAN_CN_API_KEY`），不是平台 Key。

## 安装

**从 DSH 插件市场安装（推荐）。** 打开 **Plugins → Discover** 搜索 `dsh-qwen-mcp`，或命令行：

```sh
dsh plugin add dsh-qwen-mcp
```

**然后配置你的 API Key。** 插件在运行时从 DSH 凭据引用读取鉴权，自身不存任何密钥。

**平台钥匙可以直接在面板里填（推荐）**：打开 **设置 → 插件 → 千问 MCP**，把 `sk-ws-` 钥匙粘贴进顶部「平台钥匙 · QWEN_MCP_KEY」卡片，点「保存并启动」。钥匙经 DSH 官方凭据接口写入凭据库——不进任何配置文件——MCP 管理器自动重连等待中的服务。卡片会校验 `sk-ws-` 前缀（误贴 `sk-sp-` Token Plan Key 有专门提示），保存后只显示脱敏预览，支持替换与两段式确认移除。

也可以直接编辑 `~/.dsh/.credentials.yaml`：

```yaml
version: 1
refs:
  QWEN_MCP_KEY: sk-ws-…                # 平台 API Key（按量付费区）：7 个 MCP 服务用
  QWEN_TOKEN_PLAN_CN_API_KEY: sk-sp-…  # Token Plan Key：决策模型用（配了千问模型供应商的话通常已存在）
```

平台 Key 在千问平台 API Keys 页获取（按量付费区域的 `sk-ws-` Key）；`sk-sp-` 的 Token Plan Key 就是千问模型供应商在用的那把。凭据文件改动 DSH 会自动热加载。

## 控制面板

**设置 → 插件 →「千问 MCP」标签页。**

- **平台钥匙卡片**——填写 `sk-ws-` 平台钥匙（QWEN_MCP_KEY）启动 7 个服务；经官方凭据接口保存，带前缀校验、脱敏预览、替换与两段式确认移除。未配置时卡片会说明：服务处于「等待凭据」，联网搜索退回内置 `web_search`。
- **逐行开关**——8 行：7 个 MCP 服务 + 决策模型。关掉任意一行，其工具立即从模型工具列表移除，重新打开即恢复。
- **实时状态徽章**——已连接 / 连接中 / 重连中 / 已停用 / 失败 / 等待凭据，来自 MCP 管理器的实时流（决策模型行显示启用/停用状态）。
- **重启按钮**——以全新重连预算重建单个 MCP 服务的连接。

面板底部有一行诊断小字，实时显示状态流状态；任何连接问题都会就地给出原因。

## 原理

- 包的 `cordis.patch.yml` 把 7 个服务配置为 DSH 内置 `dsh-mcp-manager` 的**受管条目**——没有自定义 Host 代码、没有后台进程。连接、重连、状态由管理器负责；`enabled` 标志就是原生的逐服务开关，经 DSH 设置服务持久化。
- 鉴权使用 `${credential:QWEN_MCP_KEY}` 模板 + `expandTemplates`：密钥运行时从 DSH 凭据库解析，诊断信息自动脱敏。**密钥永远不会出现在插件配置、仓库或会话日志里。**
- 浏览器半边（`client.js`）注册设置标签页，遵循两条 DSH 客户端插件规则：每个用到的 Remote 命名空间必须作为独立服务注入（`remote`、`remote.mcpManager`、`remote.settings`、`remote.credentials`）；流式 Remote 返回句柄，需先 `await` 再迭代。
- 决策模型工具用**原生条件注册**（`when`）挂在宿主侧：它的开关是一个 volatile 配置字段（经设置服务写入），关闭时工具实时从模型目录移除——与停用 MCP 服务的效果完全一致。工具每次调用解析 `QWEN_TOKEN_PLAN_CN_API_KEY`，换 Key 即时生效无需重启。
- **工具路由提示词**——Host 半边还注册了一个动态 `systemPrompt.section`：回调检查每个模型步骤实际可用的工具集，存在 `mcp__qwen-*` 工具时告诉模型优先使用它们而非内置 `web_search` / `web_fetch`（仅当对应千问工具缺席或调用失败才回退）；服务停用、等待凭据或被限制时，该 section 不输出任何内容。不修改、不停用宿主的任何其他插件。
- Web GUI 与 Desktop 均可用。唯一依赖是 `@deepseek-ai/schemastery`（配置 schema 用）；面板模块是原样分发的纯 JavaScript。

## 局限

- **需要订阅**——服务与免费额度随 Token Plan 标准版 / Pro 附赠；未订阅时调用可通过鉴权但按目录价计费。
- **决策模型扣 Credits**——它是 Token Plan 模型，`qwen_decide` 调用按模型 Credits 计费（官方文档注明仅支持个人版），与 7 个服务的免费 Harness 权益不同。
- **七服务共用一把钥匙**——One Key 机制下所有服务用同一把平台 Key 鉴权，平台不支持逐服务密钥。
- **没有 OAuth**——平台只提供静态 API Key，没有可自动化的登录流程。
- **语音识别需要公网 URL**——`bailian_speech_to_text` 只接受公网 HTTPS 链接的音视频，与上游服务契约一致。

## 兼容性

- DeepSeek Harness `0.2.x`（使用 `dsh-mcp-manager` 受管条目、`${credential:…}` 模板、客户端 Remote/模块系统）。
- 零依赖、零构建；面板模块是原样分发的纯 JavaScript。

## 开发

结构：`cordis.patch.yml`（7 个受管服务条目）、`client.js`（设置标签页面板，含平台钥匙卡片）、`index.js`（Host 半边——`qwen_decide` 工具、配置 schema 与工具路由提示词 section）、`docs/DETAIL.md`（插件详情页）、`locale/`、`icon.svg`。本地迭代：用插件管理器把当前目录作为 link bundle 安装。

## 版本记录

| 版本 | 变更 |
|---|---|
| 1.2.0 | 面板新增平台钥匙填写卡片：粘贴 `sk-ws-` 钥匙经官方凭据接口保存（前缀校验、`sk-sp-` 专门提示、脱敏预览、替换、两段式确认移除），等待凭据的服务自动重连。新增动态工具路由提示词：千问 MCP 工具可用时引导模型优先使用，而非内置 `web_search` / `web_fetch`；不触碰宿主其他插件。修复深色模式对比度：`brand-primary` 是反色中性色（深色下近白），主按钮文字与开关旋钮改随 `bg-base`。面板样式迁移到现行 `--dsw-alias-*` 令牌集。 |
| 1.1.1 | 文档：新增「千问工具接入现状」如实说明（技能包在维护但滞后于平台；MCP 权益无在维护的安装器）。无代码改动。 |
| 1.1.0 | 新增决策模型：`qwen_decide` 原生工具接入 `decision-model-preview`（choice/score/noul 问题，返回 choice/probabilities/confidence），面板独立开关（volatile 配置）；运行时鉴权取自 `QWEN_TOKEN_PLAN_CN_API_KEY`。 |
| 1.0.0 | 首个版本。7 个 Harness 权益 MCP 服务接入 dsh-mcp-manager 受管条目；逐服务启用开关；设置 → 插件面板（实时状态 / 重启 / 流诊断）；`${credential:QWEN_MCP_KEY}` 运行时鉴权；双语文档。 |

## 许可证

[MIT](./LICENSE) © PaysNatal

---

<sub>与阿里云 / 千问平台无隶属关系。「Qwen」等名称归各自所有者。</sub>