// dsh-qwen-mcp — host half.
//
// The seven Harness-entitlement MCP services are configured as managed entries on
// dsh-mcp-manager (see cordis.patch.yml); this module additionally registers the
// decision-model tool (`qwen_decide`), a direct Token Plan API (not MCP) for
// structured judgments: choice / score / noul questions over a state object,
// answered with choice, confidence, and probabilities — no generated prose.
// It also contributes a dynamic system-prompt section that, while Qwen MCP
// tools are admitted for a step, tells the model to prefer them over the
// built-in web_search / web_fetch.
//
// Auth resolves at call time from the DSH credential reference
// QWEN_TOKEN_PLAN_CN_API_KEY (the sk-sp- Token Plan key). The key value never
// enters configuration, logs, or session records.

import z from '@deepseek-ai/schemastery'

export const name = 'dsh-qwen-mcp'
export const inject = ['tools', 'credentials', 'systemPrompt']

// `decisionModelEnabled` is volatile: the settings service exposes it, the panel
// toggles it live, and the tool's activation condition reads it per model step —
// off removes the tool from the catalog exactly like a disabled MCP server.
export const Config = z.object({
  decisionModelEnabled: z.boolean().default(true).volatile(),
})

const ENDPOINT = 'https://token-plan.maas.qianwenaiapi.com/compatible-mode/v1/systemone'
const MODEL = 'decision-model-preview'
const CREDENTIAL_REF = 'QWEN_TOKEN_PLAN_CN_API_KEY'

export function apply(ctx, config) {
  const disposeTool = ctx.tools.register({
    name: 'qwen_decide',
    description:
      'Ask the Qwen decision model for structured judgments. Send a state object (the content to judge, any shape) and typed questions; each question returns choice/probabilities/confidence with no generated prose. Question types: "choice" (pick one named option, describe each option in criteria), "score" (rate against ordered levels), "noul" (probability 0-1). Use for classification, moderation, routing, threshold checks, and other verdict-style calls instead of asking a chat model to output JSON.',
    parameters: {
      type: 'object',
      properties: {
        state: {
          type: 'object',
          description:
            'The content to judge, as a JSON object. Put each item to evaluate as a separate entry with an id so questions can reference it, e.g. {"comments":[{"id":1,"text":"..."}]}.',
        },
        questions: {
          type: 'object',
          description:
            'Questions keyed by custom id. Each value: {type:"choice",instructions:string,criteria:{optionName:description,...}} or {type:"score",instructions,scale:[...]}, or {type:"noul",instructions}. One call may mix types and evaluate many items in parallel.',
          additionalProperties: { type: 'object' },
        },
      },
      required: ['state', 'questions'],
    },
    output: {
      schema: { type: 'object' },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args, exec) {
      const hit = await ctx.credentials.resolve(CREDENTIAL_REF)
      if (!hit || !hit.value) {
        throw new Error(
          `credential ${CREDENTIAL_REF} is not configured: add the Token Plan key (sk-sp-…) to ~/.dsh/.credentials.yaml refs`,
        )
      }
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hit.value}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ model: MODEL, state: args.state, questions: args.questions }),
        signal: exec.signal,
      })
      const text = await response.text()
      if (!response.ok) {
        throw new Error(`decision model HTTP ${response.status}: ${text.slice(0, 300)}`)
      }
      let parsed
      try {
        parsed = JSON.parse(text)
      } catch {
        throw new Error(`decision model returned non-JSON body: ${text.slice(0, 300)}`)
      }
      if (!parsed || typeof parsed !== 'object' || parsed.answers === undefined) {
        throw new Error(`decision model response has no answers field: ${text.slice(0, 300)}`)
      }
      return parsed
    },
    timeoutMs: 30000,
  }, {
    // Off removes the tool from the model's catalog and dispatch (native
    // conditional registration), mirroring a disabled MCP server.
    when: () => config.decisionModelEnabled.get(),
  })

  ctx.effect(() => disposeTool, 'dsh-qwen-mcp: qwen_decide tool')

  // Tool-routing guidance: while Qwen MCP tools are admitted for a model step,
  // tell the model to prefer them over the built-in equivalents. The section
  // callback reads that step's own tool set, so it contributes nothing while
  // the servers are disabled, waiting for credentials, or restricted away —
  // no other host plugin is touched.
  const ROUTING = [
    { prefix: 'mcp__qwen-search__', use: 'web search — prefer these over the built-in web_search' },
    { prefix: 'mcp__qwen-web__', use: 'fetching and reading web pages — prefer these over the built-in web_fetch' },
    { prefix: 'mcp__qwen-code__', use: 'code execution and data analysis' },
    { prefix: 'mcp__qwen-vsearch__', use: 'vertical search (POI / medical)' },
    { prefix: 'mcp__qwen-image__', use: 'image generation, editing, and fusion' },
    { prefix: 'mcp__qwen-tts__', use: 'text-to-speech synthesis' },
    { prefix: 'mcp__qwen-asr__', use: 'speech-to-text recognition' },
  ]
  const disposeSection = ctx.systemPrompt.section({
    name: 'qwen-mcp-tool-routing',
    order: 9500,
    interpolate: false,
    text: ({ scope, toolSet }) => {
      if (!toolSet) return ''
      let names
      try { names = ctx.tools.definitions(scope, toolSet).map((d) => d.name) } catch { return '' }
      const rows = []
      for (const r of ROUTING) {
        const tools = names.filter((n) => n.startsWith(r.prefix))
        if (tools.length > 0) rows.push('- ' + tools.join(', ') + ': ' + r.use)
      }
      if (rows.length === 0) return ''
      return 'Qwen MCP services are connected in this session. Prefer the Qwen tools below for the matching tasks:\n'
        + rows.join('\n')
        + '\nFall back to the built-in web_search / web_fetch only when the matching Qwen tool is not in your tool set or a call fails.'
    },
  })
  ctx.effect(() => disposeSection, 'dsh-qwen-mcp: tool-routing prompt section')
}