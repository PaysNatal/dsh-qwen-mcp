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
    // The decision tool lives on this plugin's own entry (volatile config switch).
    const PLUGIN_NS = 'qwen-mcp-panel';
    const DECISION = { name: 'decision-model', label: '决策模型', desc: 'decision-model-preview · qwen_decide（直连接口，非 MCP）' };
    // The seven MCP servers resolve this credentials-store reference at runtime
    // (`Bearer ${credential:QWEN_MCP_KEY}` in cordis.patch.yml). The panel stores
    // the value through the official credentials Remote; it never enters config.
    const KEY_REF = 'QWEN_MCP_KEY';
    const errMsg = (e) => (e && e.message ? e.message : String(e));

    const css = {
      wrap: { display: 'flex', flexDirection: 'column', gap: 8, padding: '4px 0', maxWidth: 760 },
      head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
      title: { fontSize: 15, fontWeight: 600, color: 'var(--dsw-alias-label-primary, #1f2329)' },
      sub: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #8a919f)' },
      row: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10,
        border: '1px solid var(--dsw-alias-border-l1, #e5e6eb)', background: 'var(--dsw-alias-bg-layer-1, #fff)' },
      info: { flex: 1, minWidth: 0 },
      name: { fontSize: 14, fontWeight: 500, color: 'var(--dsw-alias-label-primary, #1f2329)' },
      desc: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #8a919f)', marginTop: 2,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      badge: { fontSize: 12, padding: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap' },
      btn: { fontSize: 12, padding: '4px 10px', borderRadius: 6, cursor: 'pointer',
        border: '1px solid var(--dsw-alias-border-l2, #e5e6eb)', background: 'transparent',
        color: 'var(--dsw-alias-label-secondary, #4e5969)' },
      switch: (on) => ({ position: 'relative', width: 36, height: 20, borderRadius: 999, cursor: 'pointer',
        border: 'none', padding: 0, flexShrink: 0, transition: 'background .15s ease',
        background: on ? 'var(--dsw-alias-brand-primary, #6c5ce7)' : 'var(--dsw-alias-state-idle-primary, #c9cdd4)' }),
      knob: (on) => ({ position: 'absolute', top: 2, left: on ? 18 : 2, width: 16, height: 16,
        borderRadius: 999, background: 'var(--dsw-alias-bg-base, #fff)', transition: 'left .15s ease' }),
      err: { fontSize: 12, color: 'var(--dsw-alias-state-error-primary, #f53f3f)', padding: '8px 0' },
      diag: { fontSize: 11, color: 'var(--dsw-alias-label-secondary, #a9aeb8)', padding: '6px 0 0',
        userSelect: 'text', cursor: 'text' },
      // Platform-key card: same surface/border language as the service rows.
      keyCard: { display: 'flex', flexDirection: 'column', gap: 8, padding: '12px', borderRadius: 10,
        border: '1px solid var(--dsw-alias-border-l1, #e5e6eb)', background: 'var(--dsw-alias-bg-layer-1, #fff)' },
      keyHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
      keyTitle: { fontSize: 14, fontWeight: 600, color: 'var(--dsw-alias-label-primary, #1f2329)' },
      keySub: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #8a919f)', marginTop: 2 },
      keyMeta: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #4e5969)', userSelect: 'text' },
      keyRow: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
      input: { flex: 1, minWidth: 220, fontSize: 13, padding: '6px 10px', borderRadius: 6,
        border: '1px solid var(--dsw-alias-border-l2, #e5e6eb)', background: 'var(--dsw-alias-bg-base, #fff)',
        color: 'var(--dsw-alias-label-primary, #1f2329)', outline: 'none' },
      btnPrimary: { fontSize: 12, padding: '6px 12px', borderRadius: 6, cursor: 'pointer', border: 'none',
        // brand-primary is an inverted neutral (near-black in light, near-white in
        // dark), so the on-brand text must follow bg-base, not a fixed white.
        background: 'var(--dsw-alias-brand-primary, #6c5ce7)', color: 'var(--dsw-alias-bg-base, #fff)', whiteSpace: 'nowrap' },
      ok: { fontSize: 12, color: 'var(--dsw-alias-state-success-primary, #00b42a)', padding: '2px 0' },
      warn: { fontSize: 12, color: 'var(--dsw-alias-state-warn-primary, #ff7d00)', padding: '2px 0' },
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

    // Read durable flags from the settings namespaces (unary, always available
    // even when the status stream is not): MCP server enabled flags from
    // mcp-manager, the decision-tool switch from this plugin's own entry.
    // Handles either describe() return shape.
    async function readConfigState(remote) {
      const d = await remote.settings.describe();
      const rows = Array.isArray(d) ? d : (d && (d.namespaces || d.descriptors || d.entries)) || [];
      const find = (ns) => rows.find((x) => x && x.ns === ns);
      const out = { servers: null, decision: null };
      const serverRow = find(NS);
      if (serverRow && serverRow.value && serverRow.value.servers) {
        const map = {};
        for (const s of SERVERS) map[s.name] = serverRow.value.servers[s.name]
          ? serverRow.value.servers[s.name].enabled !== false : true;
        out.servers = map;
      }
      const pluginRow = find(PLUGIN_NS);
      if (pluginRow && pluginRow.value && typeof pluginRow.value.decisionModelEnabled === 'boolean') {
        out.decision = pluginRow.value.decisionModelEnabled;
      }
      return out;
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
        const [decisionOn, setDecisionOn] = useState(null); // decision tool switch (plugin config)
        const [error, setError] = useState(null);
        const [diag, setDiag] = useState('初始化…');
        const [busy, setBusy] = useState({});
        // Platform-key card state. keyInfo is the UI-safe describe() view
        // ({ configured, source?, writable, masked? }) — never the value itself.
        const [keyInfo, setKeyInfo] = useState(null);
        const [keyDraft, setKeyDraft] = useState('');
        const [keyShow, setKeyShow] = useState(false);
        const [keyBusy, setKeyBusy] = useState(false);
        const [keyMsg, setKeyMsg] = useState(null); // { kind: 'ok' | 'err' | 'warn', text: string }
        // Two-step remove confirmation: first click arms, second executes; the
        // arm expires so a stale "confirm" cannot fire later.
        const [removeArm, setRemoveArm] = useState(false);
        const keyBusyRef = useRef(false);   // synchronous guard against double-submit
        const removeTimerRef = useRef(null);
        const ctxRef = useRef(ctx);
        ctxRef.current = ctx;

        const refreshKey = useCallback(async () => {
          const remote = resolveRemote(ctxRef.current);
          if (!remote || !remote.credentials) return;
          try {
            const info = await remote.credentials.describe([KEY_REF]);
            setKeyInfo((info && info[KEY_REF]) || { configured: false, writable: true });
          } catch (e) {
            setKeyInfo({ configured: false, writable: true, failed: true });
            setKeyMsg({ kind: 'err', text: '密钥状态读取失败：' + errMsg(e).slice(0, 160) });
          }
        }, []);

        const saveKey = useCallback(async () => {
          if (keyBusyRef.current) return;
          const remote = resolveRemote(ctxRef.current);
          if (!remote || !remote.credentials) { setKeyMsg({ kind: 'err', text: 'credentials Remote 不可用，无法保存密钥' }); return; }
          const value = keyDraft.trim();
          if (!value) { setKeyMsg({ kind: 'err', text: '请先填写平台钥匙（sk-ws- 开头）' }); return; }
          if (!value.startsWith('sk-ws-')) {
            setKeyMsg({ kind: 'err', text: value.startsWith('sk-sp-')
              ? '这是 Token Plan Key（sk-sp-），仅供决策模型使用；MCP 服务需要千问AI平台钥匙（sk-ws- 开头）'
              : '平台钥匙应以 sk-ws- 开头，请从千问AI平台复制按量付费 Key' });
            return;
          }
          if (value.length <= 10) { setKeyMsg({ kind: 'err', text: '钥匙不完整：sk-ws- 后面还应有密钥正文，请重新复制完整 Key' }); return; }
          keyBusyRef.current = true;
          setKeyBusy(true);
          try {
            // Store through the official credentials Remote: the value crosses the
            // wire only in this direction and lands in the credentials store, never
            // in configuration. mcp-manager retries waiting-credentials instances
            // as soon as the referenced value updates.
            await remote.credentials.set(KEY_REF, value);
            setKeyDraft('');
            setKeyShow(false);
            setKeyMsg({ kind: 'ok', text: '密钥已保存，等待凭据的服务将自动重连；若服务显示「失败」，请核对钥匙是否有效' });
            await refreshKey();
          } catch (e) { setKeyMsg({ kind: 'err', text: '保存失败：' + errMsg(e).slice(0, 160) }); }
          finally { keyBusyRef.current = false; setKeyBusy(false); }
        }, [keyDraft, refreshKey]);

        const removeKey = useCallback(async () => {
          if (keyBusyRef.current) return;
          const remote = resolveRemote(ctxRef.current);
          if (!remote || !remote.credentials) { setKeyMsg({ kind: 'err', text: 'credentials Remote 不可用，无法移除密钥' }); return; }
          keyBusyRef.current = true;
          setKeyBusy(true);
          try {
            await remote.credentials.unset(KEY_REF);
            setKeyMsg({ kind: 'ok', text: '密钥已移除，MCP 服务回到等待凭据状态' });
            await refreshKey();
          } catch (e) { setKeyMsg({ kind: 'err', text: '移除失败：' + errMsg(e).slice(0, 160) }); }
          finally { keyBusyRef.current = false; setKeyBusy(false); }
        }, [refreshKey]);

        const disarmRemove = () => {
          if (removeTimerRef.current) { clearTimeout(removeTimerRef.current); removeTimerRef.current = null; }
          setRemoveArm(false);
        };

        const onRemoveClick = () => {
          if (!removeArm) {
            setRemoveArm(true);
            setKeyMsg({ kind: 'warn', text: '再次点击「确认移除」将删除钥匙，7 个 MCP 服务会回到等待凭据' });
            if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
            removeTimerRef.current = setTimeout(() => { setRemoveArm(false); setKeyMsg(null); }, 6000);
            return;
          }
          disarmRemove();
          void removeKey();
        };

        useEffect(() => {
          let cancelled = false;

          const refreshConfig = async () => {
            const remote = resolveRemote(ctxRef.current);
            if (!remote || !remote.settings) { setDiag('settings Remote 不可用'); return; }
            try {
              const st = await readConfigState(remote);
              if (!cancelled) {
                if (st.servers) setConfig(st.servers);
                if (st.decision !== null) setDecisionOn(st.decision);
              }
            } catch (e) { if (!cancelled) setDiag('配置读取失败: ' + (e && e.message ? e.message : String(e)).slice(0, 140)); }
          };
          void refreshConfig();
          void refreshKey();

          // Refresh the key badge when the reference changes elsewhere (another
          // settings surface, a direct file edit observed by the store). Optional:
          // forwarded events need interactions=answer; degrade silently without it.
          let offCred = null;
          try {
            const remote = resolveRemote(ctxRef.current);
            if (remote && typeof remote.$on === 'function') {
              offCred = remote.$on('credentials/reference-updated', (ref) => {
                if (ref === KEY_REF) void refreshKey();
              });
            }
          } catch {}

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

          return () => {
            cancelled = true;
            if (typeof offCred === 'function') offCred();
            if (removeTimerRef.current) { clearTimeout(removeTimerRef.current); removeTimerRef.current = null; }
          };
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

        const toggleDecision = useCallback(async (next) => {
          const remote = resolveRemote(ctxRef.current);
          if (!remote || !remote.settings) { setError('settings Remote 不可用，切换失败'); return; }
          try {
            await remote.settings.mutate(PLUGIN_NS, [
              { op: 'set', path: ['decisionModelEnabled'], value: next },
            ]);
            setError(null);
            setDecisionOn(next);
          } catch (e) { setError('决策模型切换失败：' + (e && e.message ? e.message : String(e))); }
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
          (function keyCard() {
            const configured = !!(keyInfo && keyInfo.configured);
            const writable = !keyInfo || keyInfo.writable !== false;
            const km = keyInfo === null
              ? { text: '读取中…', bg: 'rgba(138,145,159,.14)', fg: 'var(--dsw-alias-state-idle-primary, #8a919f)' }
              : keyInfo.failed
                ? { text: '未知', bg: 'rgba(138,145,159,.14)', fg: 'var(--dsw-alias-state-idle-primary, #8a919f)' }
                : configured
                  ? { text: '已配置', bg: 'color-mix(in srgb, var(--dsw-alias-state-success-primary, #00b42a) 12%, transparent)', fg: 'var(--dsw-alias-state-success-primary, #00b42a)' }
                  : { text: '未配置', bg: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary, #ff7d00) 14%, transparent)', fg: 'var(--dsw-alias-state-warn-primary, #ff7d00)' };
            return h('div', { style: css.keyCard },
              h('div', { style: css.keyHead },
                h('div', { style: css.info },
                  h('div', { style: css.keyTitle }, '平台钥匙 · QWEN_MCP_KEY'),
                  h('div', { style: css.keySub }, '千问AI平台按量付费 Key（sk-ws- 开头），用于启动下方 7 个 MCP 服务')),
                h('span', { style: { ...css.badge, background: km.bg, color: km.fg } }, km.text)),
              configured
                ? h('div', { style: css.keyMeta }, '当前：' + (keyInfo.masked || '已保存') +
                    (keyInfo.source ? '（来源：' + keyInfo.source + '）' : '') + ' · 输入新钥匙可替换')
                : h('div', { style: css.keySub }, '未配置钥匙时，下方服务处于「等待凭据」，联网搜索会退回 DeepSeek 内置 web_search。'),
              !writable ? h('div', { style: css.warn }, '当前凭据来源不可写，无法在此保存或移除钥匙') : null,
              h('div', { style: css.keyRow },
                h('input', {
                  type: keyShow ? 'text' : 'password', value: keyDraft,
                  placeholder: configured ? '输入新钥匙以替换…' : 'sk-ws-…',
                  autoComplete: 'new-password', spellCheck: false, 'aria-label': 'QWEN_MCP_KEY 平台钥匙',
                  style: css.input, disabled: keyBusy || !writable,
                  onChange: (e) => { setKeyDraft(e.target.value); setKeyMsg(null); disarmRemove(); },
                  onKeyDown: (e) => { if (e.key === 'Enter' && !keyBusy) void saveKey(); },
                }),
                h('button', { style: css.btn, disabled: keyBusy, 'aria-pressed': keyShow, onClick: () => setKeyShow(!keyShow) }, keyShow ? '隐藏' : '显示'),
                h('button', { style: css.btnPrimary, disabled: keyBusy || !writable, onClick: () => void saveKey() },
                  keyBusy ? '保存中…' : (configured ? '替换钥匙' : '保存并启动')),
                configured ? h('button', { style: css.btn, disabled: keyBusy || !writable, onClick: onRemoveClick },
                  removeArm ? '确认移除' : '移除') : null),
              keyMsg ? h('div', { style: keyMsg.kind === 'ok' ? css.ok : keyMsg.kind === 'warn' ? css.warn : css.err }, keyMsg.text) : null);
          })(),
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
          (function decisionRow() {
            const on = decisionOn === null ? true : decisionOn;
            const m = statusMeta(on ? 'enabled' : 'disabled');
            return h('div', { key: DECISION.name, style: css.row },
              h('div', { style: css.info },
                h('div', { style: css.name }, DECISION.label),
                h('div', { style: css.desc }, DECISION.desc)),
              h('span', { style: { ...css.badge, background: m.bg, color: m.fg } }, m.text),
              h('button', {
                role: 'switch', 'aria-checked': on, 'aria-label': '启用 决策模型',
                style: css.switch(on), onClick: () => toggleDecision(!on),
              }, h('span', { style: css.knob(on) })));
          })(),
          h('div', { style: css.diag }, diag));
      };
    }

    return {
      // Official client-plugin pattern: the Remote facade AND each consumed namespace
      // are separate injectable services ("remote", "remote.<ns>") — injecting only the
      // facade leaves namespace proxies unwired and every call hangs forever.
      inject: ['slots', 'remote', 'remote.mcpManager', 'remote.settings', 'remote.credentials'],
      apply(pluginCtx) {
        const Panel = makePanel(pluginCtx);
        pluginCtx.slots.inject('settings.plugins.tab', () => pluginCtx.slots.register({
          name: 'settings.plugins.tab', id: 'qwen-mcp', order: 60, label: '千问 MCP',
        }, Panel));
      },
    };
  },
});