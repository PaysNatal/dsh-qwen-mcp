window.__ModuleLoader__.load({
  id: 'dsh-qwen-mcp',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;

    // The seven managed servers (keys match cordis.patch.yml / the mcp-manager entry).
    const SERVERS = [
      { name: 'qwen-search', label: '联网搜索增强版', desc: 'EnhancedSearch · search_pro' },
      { name: 'qwen-web', label: '网页解析', desc: 'WebFetch · web_fetch' },
      { name: 'qwen-code', label: '代码解释器', desc: 'CodeInterpreter · execute_code' },
      { name: 'qwen-vsearch', label: '垂类搜索', desc: 'VerticalSearch · poi / medical' },
      { name: 'qwen-image', label: '图像生成', desc: 'TextGenerateImage · gen / edit / fusion' },
      { name: 'qwen-tts', label: '语音合成', desc: 'TextGenerateSpeech · bailian_tts' },
      { name: 'qwen-asr', label: '语音识别', desc: 'SpeechGenerateText · speech_to_text' },
    ];
    // Settings namespace = the owning Loader entry id of dsh-mcp-manager.
    const NS = 'mcp-manager';

    const css = {
      wrap: { display: 'flex', flexDirection: 'column', gap: 8, padding: '4px 0', maxWidth: 760 },
      head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
      title: { fontSize: 15, fontWeight: 600, color: 'var(--dsw-alias-text-primary, #1f2329)' },
      sub: { fontSize: 12, color: 'var(--dsw-alias-text-tertiary, #8a919f)' },
      row: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10,
        border: '1px solid var(--dsw-alias-border, #e5e6eb)', background: 'var(--dsw-alias-bg-container, #fff)' },
      info: { flex: 1, minWidth: 0 },
      name: { fontSize: 14, fontWeight: 500, color: 'var(--dsw-alias-text-primary, #1f2329)' },
      desc: { fontSize: 12, color: 'var(--dsw-alias-text-tertiary, #8a919f)', marginTop: 2,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      badge: { fontSize: 12, padding: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap' },
      btn: { fontSize: 12, padding: '4px 10px', borderRadius: 6, cursor: 'pointer',
        border: '1px solid var(--dsw-alias-border, #e5e6eb)', background: 'transparent',
        color: 'var(--dsw-alias-text-secondary, #4e5969)' },
      switch: (on) => ({ position: 'relative', width: 36, height: 20, borderRadius: 999, cursor: 'pointer',
        border: 'none', padding: 0, flexShrink: 0, transition: 'background .15s ease',
        background: on ? 'var(--dsw-alias-brand, #6c5ce7)' : 'var(--dsw-alias-fill-tertiary, #c9cdd4)' }),
      knob: (on) => ({ position: 'absolute', top: 2, left: on ? 18 : 2, width: 16, height: 16,
        borderRadius: 999, background: '#fff', transition: 'left .15s ease' }),
      err: { fontSize: 12, color: 'var(--dsw-alias-danger, #f53f3f)', padding: '8px 0' },
      diag: { fontSize: 11, color: 'var(--dsw-alias-text-quaternary, #a9aeb8)', padding: '6px 0 0',
        userSelect: 'text', cursor: 'text' },
    };

    function statusMeta(state) {
      switch (state) {
        case 'connected': return { text: '已连接', bg: 'rgba(0,180,42,.12)', fg: '#00b42a' };
        case 'connecting': return { text: '连接中', bg: 'rgba(255,125,0,.14)', fg: '#ff7d00' };
        case 'reconnecting': return { text: '重连中', bg: 'rgba(255,125,0,.14)', fg: '#ff7d00' };
        case 'failed': return { text: '失败', bg: 'rgba(245,63,63,.12)', fg: '#f53f3f' };
        case 'disabled': return { text: '已停用', bg: 'rgba(138,145,159,.14)', fg: '#8a919f' };
        case 'closed': return { text: '已关闭', bg: 'rgba(138,145,159,.14)', fg: '#8a919f' };
        case 'waiting-credentials': return { text: '等待凭据', bg: 'rgba(255,125,0,.14)', fg: '#ff7d00' };
        case 'enabled': return { text: '已启用', bg: 'rgba(22,93,255,.10)', fg: '#165dff' };
        default: return { text: state || '…', bg: 'rgba(138,145,159,.14)', fg: '#8a919f' };
      }
    }

    // Resolve the Remote facade lazily: ctx.get('remote') with an undefined check, then
    // the ambient property, so a missing service degrades to a visible diagnostic.
    function resolveRemote(ctx) {
      try { const r = ctx.get('remote'); if (r) return r; } catch {}
      try { if (ctx.remote) return ctx.remote; } catch {}
      return null;
    }

    // Read durable on/off flags from the settings namespace (unary, always available
    // even when the status stream is not). Handles either describe() return shape.
    async function readEnabledMap(remote) {
      const d = await remote.settings.describe();
      const rows = Array.isArray(d) ? d : (d && (d.namespaces || d.descriptors || d.entries)) || [];
      const row = rows.find((x) => x && x.ns === NS);
      const servers = row && row.value && row.value.servers;
      if (!servers) return null;
      const map = {};
      for (const s of SERVERS) map[s.name] = servers[s.name] ? servers[s.name].enabled !== false : true;
      return map;
    }

    // Consume a stream Remote robustly: the generated client method returns a
    // RemoteStreamHandle (async-iterable, possibly promise-wrapped, possibly a
    // bare .next() iterator). Yield each downlink item.
    async function* consumeStream(makeHandle, signal) {
      const handle = await makeHandle();
      if (handle && typeof handle[Symbol.asyncIterator] === 'function') {
        yield* handle; return;
      }
      if (handle && typeof handle.next === 'function') {
        for (;;) { const r = await handle.next(signal); if (r.done) return; yield r.value; }
      }
      throw new Error('watch() 返回不可迭代: ' + Object.prototype.toString.call(handle));
    }

    function makePanel(ctx) {
      return function QwenMcpPanel() {
        const [state, setState] = useState({});   // name -> { state, on }  (live stream)
        const [config, setConfig] = useState(null); // name -> enabled (durable settings)
        const [error, setError] = useState(null);
        const [diag, setDiag] = useState('初始化…');
        const [busy, setBusy] = useState({});
        const ctxRef = useRef(ctx);
        ctxRef.current = ctx;

        useEffect(() => {
          let cancelled = false;

          const refreshConfig = async () => {
            const remote = resolveRemote(ctxRef.current);
            if (!remote || !remote.settings) { setDiag('settings Remote 不可用'); return; }
            try {
              const map = await readEnabledMap(remote);
              if (!cancelled && map) { setConfig(map); setDiag((d) => (/流/.test(d) ? d : '配置已读取') + ''); }
            } catch (e) { if (!cancelled) setDiag('配置读取失败: ' + (e && e.message ? e.message : String(e)).slice(0, 140)); }
          };
          void refreshConfig();

          (async () => {
            for (;;) {
              if (cancelled) return;
              const remote = resolveRemote(ctxRef.current);
              if (!remote || !remote.mcpManager) {
                setDiag('mcpManager Remote 不可用（remote=' + (remote ? '有' : '无') + '）');
                await new Promise((r) => setTimeout(r, 3000));
                continue;
              }
              try {
                let n = 0;
                for await (const list of consumeStream(
                  () => remote.mcpManager.watch(new AbortController().signal),
                )) {
                  if (cancelled) break;
                  const map = {};
                  for (const v of list || []) map[v.name] = {
                    state: (v.status && v.status.state) || 'unknown',
                    on: !((v.status && v.status.state) === 'disabled'),
                  };
                  setState(map);
                  n += 1;
                  setDiag('状态流已连接（收到 ' + n + ' 帧）');
                }
                setDiag('状态流正常结束（' + n + ' 帧）');
                return;
              } catch (e) {
                if (cancelled) return;
                setDiag('状态流错误: ' + (e && e.message ? e.message : String(e)).slice(0, 160));
                await new Promise((r) => setTimeout(r, 3000));
                if (cancelled) return;
              }
            }
          })();

          return () => { cancelled = true; };
        }, []);

        const toggle = useCallback(async (name, next) => {
          const remote = resolveRemote(ctxRef.current);
          if (!remote || !remote.settings) { setError('settings Remote 不可用，切换失败'); return; }
          setBusy((b) => ({ ...b, [name]: true }));
          try {
            await remote.settings.mutate(NS, [
              { op: 'set', path: ['servers', name, 'enabled'], value: next },
            ]);
            setError(null);
            setConfig((c) => (c ? { ...c, [name]: next } : c));
          } catch (e) { setError('切换失败：' + (e && e.message ? e.message : String(e))); }
          finally { setBusy((b) => ({ ...b, [name]: false })); }
        }, []);

        const restart = useCallback(async (name) => {
          const remote = resolveRemote(ctxRef.current);
          if (!remote || !remote.mcpManager) { setError('mcpManager Remote 不可用，重启失败'); return; }
          setBusy((b) => ({ ...b, [name]: true }));
          try { await remote.mcpManager.restart(name); setError(null); }
          catch (e) { setError('重启失败：' + (e && e.message ? e.message : String(e))); }
          finally { setBusy((b) => ({ ...b, [name]: false })); }
        }, []);

        return h('div', { style: css.wrap },
          h('div', { style: css.head },
            h('div', null,
              h('div', { style: css.title }, '千问 MCP 服务'),
              h('div', { style: css.sub }, 'Token Plan Harness 权益 · 单独开关与实时状态'))),
          error ? h('div', { style: css.err }, error) : null,
          SERVERS.map((s) => {
            const live = state[s.name];
            const on = live ? live.on : (config ? config[s.name] !== false : true);
            const st = live ? live.state : (config ? (config[s.name] !== false ? 'enabled' : 'disabled') : 'connecting');
            const m = statusMeta(st);
            return h('div', { key: s.name, style: css.row },
              h('div', { style: css.info },
                h('div', { style: css.name }, s.label),
                h('div', { style: css.desc }, s.desc)),
              h('span', { style: { ...css.badge, background: m.bg, color: m.fg } }, m.text),
              h('button', { style: css.btn, disabled: !!busy[s.name], onClick: () => restart(s.name) }, '重启'),
              h('button', {
                role: 'switch', 'aria-checked': on, 'aria-label': '启用 ' + s.label,
                style: css.switch(on), disabled: !!busy[s.name], onClick: () => toggle(s.name, !on),
              }, h('span', { style: css.knob(on) })));
          }),
          h('div', { style: css.diag }, diag));
      };
    }

    return {
      // Official client-plugin pattern: the Remote facade AND each consumed namespace
      // are separate injectable services ("remote", "remote.<ns>") — injecting only the
      // facade leaves namespace proxies unwired and every call hangs forever.
      inject: ['slots', 'remote', 'remote.mcpManager', 'remote.settings'],
      apply(pluginCtx) {
        const Panel = makePanel(pluginCtx);
        pluginCtx.slots.inject('settings.plugins.tab', () => pluginCtx.slots.register({
          name: 'settings.plugins.tab', id: 'qwen-mcp', order: 60, label: '千问 MCP',
        }, Panel));
      },
    };
  },
});