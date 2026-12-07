# 千问 MCP（Token Plan 权益）

把千问 Token Plan 附赠的 7 个 Harness 权益 MCP 服务接入 DeepSeek Harness，提供 11 个原生工具，并把 `decision-model-preview` 决策模型注册为原生 `qwen_decide` 工具；在设置里提供逐个服务的开关与实时状态。

## 控制面板在哪

**设置 → 插件 → 「千问 MCP」标签页**（左下角齿轮打开设置，选择「插件」区块，在顶部标签行中切换到「千问 MCP」）。

注意：面板不在左侧栏的「插件」安装页——那个页面只展示本插件的说明；交互控制都在设置面板的标签页里。

## 面板功能

- **平台钥匙填写**：顶部「平台钥匙 · QWEN_MCP_KEY」卡片，粘贴千问AI平台按量付费 Key（`sk-ws-` 开头）后点「保存并启动」。钥匙存入 DSH 凭据库（不写入任何配置文件），处于「等待凭据」的服务自动重连；已配置时显示脱敏预览，可替换或移除。
- **单独开关**：8 行（7 个 MCP 服务 + 决策模型）各自独立启用/停用，停用后该服务的工具立即从模型工具列表中移除，恢复打开后自动重连。
- **实时状态**：已连接 / 连接中 / 已停用 / 失败 / 等待凭据。
- **重启**：对单个 MCP 服务重建连接（重置重连预算）。

## 平台钥匙（QWEN_MCP_KEY）

7 个 MCP 服务共用一把千问AI平台钥匙（`sk-ws-` 开头，按量付费 Key）。未配置时所有服务停留在「等待凭据」，它们的工具（含 `mcp__qwen-search__search_pro`）不会注册，联网搜索只能使用 DeepSeek 内置 `web_search`。

在面板顶部卡片填写并保存后：

1. 钥匙通过官方凭据接口写入 `~/.dsh/.credentials.yaml` 的 `refs.QWEN_MCP_KEY`，面板与日志只显示脱敏预览；
2. MCP 管理器监听到凭据更新，自动重试处于「等待凭据」的服务，无需重启应用；
3. 连接成功后状态徽标变为「已连接」，对应工具进入模型工具列表。

注意区分：`sk-sp-` 开头的是 Token Plan Key，仅供决策模型（`QWEN_TOKEN_PLAN_CN_API_KEY`）使用，不能启动 MCP 服务；面板会拦截并提示。

## 工具路由提示（内置搜索共存）

服务连接后，插件会向系统提示词注入一段动态指引：列出当前步骤实际可用的千问 MCP 工具，并要求模型在搜索、网页解析等任务上优先使用它们，而不是 DeepSeek 内置的 `web_search` / `web_fetch`；仅当对应千问工具不在工具列表或调用失败时才回退内置工具。服务停用、等待凭据或被限制时，该指引自动消失。不修改、不停用宿主的任何其他插件。

## 服务清单

| 服务 | 权益 | 工具 |
|---|---|---|
| qwen-search | 联网搜索增强版 | `mcp__qwen-search__search_pro` |
| qwen-web | 网页解析 | `mcp__qwen-web__web_fetch` |
| qwen-code | 代码解释器 | `mcp__qwen-code__execute_code` |
| qwen-vsearch | 垂类搜索 | `mcp__qwen-vsearch__poi_search` / `medical_search` |
| qwen-image | 图像生成 | `mcp__qwen-image__bailian_image_gen` / `image_edit` / `image_fusion` |
| qwen-tts | 语音合成 | `mcp__qwen-tts__bailian_tts` |
| qwen-asr | 语音识别 | `mcp__qwen-asr__bailian_speech_to_text` / `multichannel` |
| decision-model | 决策模型 | `qwen_decide`（直连接口，非 MCP） |

## 决策模型（qwen_decide）

`decision-model-preview` 专做结构化判断（分类 / 审核 / 路由 / 阈值），对 `state` 回答类型化问题（choice / score / noul），返回 choice、probabilities、confidence，不生成自然语言。与 7 个 MCP 服务不同：它是直连 Token Plan API、按模型 Credits 计费（无免费 Harness 权益，仅个人版），鉴权用 Token Plan Key（`sk-sp-`，引用 `QWEN_TOKEN_PLAN_CN_API_KEY`）。

## 鉴权与安全

7 个 MCP 服务用 DSH 凭据库的 `QWEN_MCP_KEY` 引用（千问AI平台 `sk-ws-` 按量付费 Key，可在面板顶部卡片填写）；决策模型用 `QWEN_TOKEN_PLAN_CN_API_KEY` 引用（`sk-sp-` Token Plan Key）。均在运行时解析；Key 本身不写入任何插件配置文件，诊断信息中自动脱敏。

## 计费

7 个 MCP 服务消耗 Token Plan 的 Harness 权益每月免费额度，不占用套餐 Credits；超出后按目录价 88 折计费。决策模型 `qwen_decide` 按模型 Credits 计费。剩余额度见千问AI平台 Token Plan 页面的「Harness 权益用量」。