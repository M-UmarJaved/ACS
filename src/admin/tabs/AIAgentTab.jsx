import React, { useState, useRef, useEffect } from 'react';
import {
  KeyRound, Sparkles, Send, Copy, Check, RotateCcw, ChevronDown,
  GraduationCap, Wallet, AlertTriangle, BookOpen, Database
} from 'lucide-react';
import {
  askGroqBIAgent,
  getStoredGroqApiKey,
  setStoredGroqApiKey
} from '../../warehouse/groqAgentEngine';

const SUGGESTED_PROMPTS = [
  { icon: Sparkles, title: 'School overview', prompt: 'Give me an overview of how the school is doing in results, attendance and fee collection.' },
  { icon: AlertTriangle, title: 'Students at risk', prompt: 'Which students are at highest risk because of low marks, poor attendance or unpaid fees? What should we do?' },
  { icon: Wallet, title: 'Fees & finance', prompt: 'Summarise fee collection, outstanding arrears and the profit & loss for recent months.' },
  { icon: BookOpen, title: 'Weak subjects', prompt: 'Which subjects have the lowest averages and highest failure rates, and in which classes?' },
  { icon: GraduationCap, title: 'Compare groups', prompt: 'Compare exam performance of Matric Biology vs Computer and Intermediate Pre-Medical vs Pre-Engineering vs ICS.' },
  { icon: Database, title: 'Data lineage', prompt: 'Show the end-to-end Data Vault and star schema lineage for student STU001.' }
];

const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/* ─────────────────────────── Markdown renderer ─────────────────────────── */

function renderInline(text, keyPrefix = '') {
  const tokens = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g);
  return tokens.map((tok, i) => {
    const k = `${keyPrefix}-${i}`;
    if (!tok) return null;
    if (tok.startsWith('`') && tok.endsWith('`')) return <code key={k} className="md-code">{tok.slice(1, -1)}</code>;
    if (tok.startsWith('**') && tok.endsWith('**')) return <strong key={k}>{tok.slice(2, -2)}</strong>;
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) return <em key={k}>{tok.slice(1, -1)}</em>;
    return <React.Fragment key={k}>{tok}</React.Fragment>;
  });
}

function MarkdownMessage({ content }) {
  if (!content) return null;
  const lines = String(content).replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();

    if (!t) { i += 1; continue; }

    // Table block
    if (t.startsWith('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const parseRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = parseRow(t);
      const body = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) { body.push(parseRow(lines[i])); i += 1; }
      out.push(
        <div key={`t${i}`} className="md-table-wrap">
          <table className="md-table">
            <thead><tr>{head.map((h, j) => <th key={j}>{renderInline(h, `th${j}`)}</th>)}</tr></thead>
            <tbody>{body.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci}>{renderInline(c, `td${ri}${ci}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings
    const h = t.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      out.push(level <= 2
        ? <h3 key={`h${i}`} className="md-h2">{renderInline(h[2], `h${i}`)}</h3>
        : <h4 key={`h${i}`} className="md-h3">{renderInline(h[2], `h${i}`)}</h4>);
      i += 1;
      continue;
    }

    // Blockquote / callout
    if (t.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) { buf.push(lines[i].trim().replace(/^>\s?/, '')); i += 1; }
      out.push(<blockquote key={`q${i}`} className="md-callout">{renderInline(buf.join(' '), `q${i}`)}</blockquote>);
      continue;
    }

    // Lists
    if (/^([-*•]|\d+\.)\s+/.test(t)) {
      const ordered = /^\d+\./.test(t);
      const items = [];
      while (i < lines.length && /^\s*([-*•]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^([-*•]|\d+\.)\s+/, ''));
        i += 1;
      }
      const ListTag = ordered ? 'ol' : 'ul';
      out.push(<ListTag key={`l${i}`} className="md-list">{items.map((it, j) => <li key={j}>{renderInline(it, `li${i}${j}`)}</li>)}</ListTag>);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(t)) { out.push(<hr key={`hr${i}`} className="md-hr" />); i += 1; continue; }

    // Paragraph (merge consecutive lines)
    const para = [t];
    i += 1;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>|\||([-*•]|\d+\.)\s)/.test(lines[i].trim())) {
      para.push(lines[i].trim());
      i += 1;
    }
    out.push(<p key={`p${i}`} className="md-p">{renderInline(para.join(' '), `p${i}`)}</p>);
  }

  return <div className="md">{out}</div>;
}

/* ─────────────────────────── Inline visuals ─────────────────────────── */

function ChartBlock({ chart }) {
  if (!chart) return null;
  if (chart.type === 'table' && chart.rows) {
    return (
      <div className="ai-visual">
        <div className="ai-visual__title">{chart.title}</div>
        <div className="md-table-wrap">
          <table className="md-table">
            <thead><tr>{(chart.columns || []).map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
            <tbody>{chart.rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    );
  }
  if (chart.type === 'bar' && chart.data) {
    const max = Math.max(...chart.data.map((x) => Number(x.value ?? x.primaryValue) || 0), 1);
    return (
      <div className="ai-visual">
        <div className="ai-visual__title">{chart.title}</div>
        <div className="ai-bars">
          {chart.data.map((item, idx) => {
            const val = Number(item.value ?? item.primaryValue) || 0;
            const pct = Math.min(100, Math.max(4, Math.round((val / max) * 100)));
            return (
              <div key={idx} className="ai-bar">
                <div className="ai-bar__row">
                  <span>{item.label}</span>
                  <span className="ai-bar__val">{item.valueLabel || item.value || val}{item.subLabel ? ` · ${item.subLabel}` : ''}</span>
                </div>
                <div className="ai-bar__track"><div className="ai-bar__fill" style={{ width: `${pct}%`, animationDelay: `${idx * 60}ms` }} /></div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
}

function CopyBtn({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="ai-icon-btn"
      title="Copy answer"
      onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}
    >
      {done ? <Check size={15} /> : <Copy size={15} />}
    </button>
  );
}

/* ─────────────────────────── Main component ─────────────────────────── */

export default function AIAgentTab({ dataWarehouse, biSummary, showToast }) {
  const [messages, setMessages] = useState([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => getStoredGroqApiKey());
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [expandedTraceId, setExpandedTraceId] = useState(null);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0 || isThinking) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isThinking]);

  const hasGroqKey = Boolean(apiKeyInput && apiKeyInput.trim().length > 10);
  const totalStudents = biSummary?.kpis?.totalStudents;

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    setStoredGroqApiKey(apiKeyInput);
    setShowKeyModal(false);
    showToast?.(apiKeyInput.trim() ? 'AI key saved — live answers enabled.' : 'AI key removed — using the built-in analyst.', 'success');
  };

  const handleSendQuestion = async (questionText) => {
    const query = (questionText ?? inputPrompt).trim();
    if (!query || isThinking) return;

    const userMsg = { id: `user-${Date.now()}`, role: 'user', timestamp: nowTime(), content: query };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputPrompt('');
    setIsThinking(true);

    try {
      const response = await askGroqBIAgent(query, dataWarehouse, nextHistory);
      setMessages((prev) => [...prev, {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        timestamp: nowTime(),
        mode: response.modelUsed || 'ACS Analyst',
        isLive: response.isLiveGroq,
        latencyMs: response.latencyMs,
        content: response.text,
        toolTraces: response.toolTraces || [],
        chart: response.chart || null
      }]);
    } catch (err) {
      setMessages((prev) => [...prev, {
        id: `err-${Date.now()}`,
        role: 'assistant',
        timestamp: nowTime(),
        mode: 'Error',
        content: `Sorry — something went wrong while reading the data warehouse.\n\n> ${err.message}`,
        toolTraces: []
      }]);
    } finally {
      setIsThinking(false);
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendQuestion();
    }
  };

  const empty = messages.length === 0;

  return (
    <div className="ai-shell">
      {/* Header strip */}
      <div className="ai-head">
        <div className="ai-head__id">
          <span className="ai-avatar"><Sparkles size={18} /></span>
          <div>
            <div className="ai-head__name">ACS Assistant</div>
            <div className="ai-head__status">
              <span className={`ai-dot ${hasGroqKey ? 'is-live' : ''}`} />
              {hasGroqKey ? 'Live AI (Groq · Llama 3.3 70B)' : 'Built-in analyst · add an AI key for richer answers'}
            </div>
          </div>
        </div>
        <div className="ai-head__actions">
          {!empty && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMessages([])} disabled={isThinking}>
              <RotateCcw size={15} /> New chat
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowKeyModal(true)}>
            <KeyRound size={15} /> {hasGroqKey ? 'AI key' : 'Add AI key'}
          </button>
        </div>
      </div>

      {/* Conversation */}
      <div className="ai-stream">
        {empty && (
          <div className="ai-empty animate-fade-in">
            <span className="ai-empty__mark"><Sparkles size={26} /></span>
            <h2 className="ai-empty__title">What would you like to know?</h2>
            <p className="ai-empty__sub">
              Ask in English or Roman Urdu. I read the school’s data warehouse
              {totalStudents ? ` (${totalStudents} students)` : ''} — results, attendance, fees and admissions — and answer with figures and next steps.
            </p>
            <div className="ai-suggest">
              {SUGGESTED_PROMPTS.map((s, i) => (
                <button key={s.title} type="button" className={`ai-suggest__card animate-fade-up delay-${(i % 4) + 1}`} onClick={() => handleSendQuestion(s.prompt)}>
                  <s.icon size={18} />
                  <strong>{s.title}</strong>
                  <span>{s.prompt}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          msg.role === 'user' ? (
            <div key={msg.id} className="ai-msg ai-msg--user animate-slide-in">
              <div className="ai-bubble">{msg.content}</div>
            </div>
          ) : (
            <div key={msg.id} className="ai-msg ai-msg--bot animate-fade-in">
              <span className="ai-avatar ai-avatar--sm"><Sparkles size={14} /></span>
              <div className="ai-answer">
                <MarkdownMessage content={msg.content} />
                <ChartBlock chart={msg.chart} />
                <div className="ai-meta">
                  <span>{msg.timestamp}</span>
                  <span>·</span>
                  <span>{msg.isLive ? 'Live AI' : 'Built-in analyst'}{msg.latencyMs ? ` · ${(msg.latencyMs / 1000).toFixed(1)}s` : ''}</span>
                  <CopyBtn text={msg.content} />
                  {msg.toolTraces?.length > 0 && (
                    <button
                      type="button"
                      className="ai-trace-toggle"
                      onClick={() => setExpandedTraceId(expandedTraceId === msg.id ? null : msg.id)}
                    >
                      How this was calculated <ChevronDown size={14} style={{ transform: expandedTraceId === msg.id ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
                    </button>
                  )}
                </div>
                {expandedTraceId === msg.id && (
                  <div className="ai-traces animate-fade-in">
                    {msg.toolTraces.map((tr, i) => (
                      <div key={i} className="ai-trace">
                        <div className="ai-trace__head">
                          <span>{i + 1}. {tr.toolName}</span>
                          <em>{tr.layer}</em>
                        </div>
                        <div className="ai-trace__sum">{tr.summary}</div>
                        <code className="ai-trace__sql">{tr.sqlEquivalent}</code>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        ))}

        {isThinking && (
          <div className="ai-msg ai-msg--bot">
            <span className="ai-avatar ai-avatar--sm"><Sparkles size={14} /></span>
            <div className="ai-thinking">
              <span className="ai-typing"><i /><i /><i /></span>
              Reading results, attendance and fee records…
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Composer */}
      <form className="ai-composer" onSubmit={(e) => { e.preventDefault(); handleSendQuestion(); }}>
        <textarea
          ref={inputRef}
          rows={1}
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about students, results, attendance, fees or admissions…"
          className="ai-composer__input"
        />
        <button type="submit" className="btn btn-primary ai-composer__send" disabled={isThinking || !inputPrompt.trim()} aria-label="Send">
          <Send size={17} />
        </button>
      </form>
      <div className="ai-foot">Answers are generated from your warehouse data. Check important figures before sharing.</div>

      {/* API key modal */}
      {showKeyModal && (
        <div className="ai-modal" onClick={() => setShowKeyModal(false)}>
          <form className="ai-modal__card animate-fade-in" onSubmit={handleSaveApiKey} onClick={(e) => e.stopPropagation()}>
            <div className="panel__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={18} /> Connect live AI (Groq)
            </div>
            <p className="panel__sub" style={{ margin: '0.5rem 0 1.1rem' }}>
              Paste a free API key from{' '}
              <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{ color: 'var(--forest-700)', fontWeight: 600 }}>console.groq.com</a>.
              It is stored only in this browser. You can also set <code>VITE_GROQ_API_KEY</code> in <code>.env</code>.
              Without a key the built-in analyst still answers from the warehouse.
            </p>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="gsk_…"
              className="form-input"
              style={{ fontFamily: 'var(--font-mono)' }}
              autoFocus
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: '1.25rem' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowKeyModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
