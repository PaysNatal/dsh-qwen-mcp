// Host half is intentionally minimal: the seven MCP services are configured as
// managed entries on dsh-mcp-manager (see cordis.patch.yml), which owns their
// lifecycle, status, and per-service `enabled` state. The client half (client.js)
// renders the control panel. No Host-side registration is needed here.
export const name = "dsh-qwen-mcp";
export function apply() {}