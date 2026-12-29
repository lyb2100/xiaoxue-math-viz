import React, { useEffect, useState } from 'react';
import { Lightbulb, Send, Sparkles, X } from 'lucide-react';
import type { Question, Subject } from '../core/types';
import {
  explainQuestion,
  followUpQuestion,
  generateSimilarPractice,
  getAIConfig,
  type AIExplainResponse,
} from '../lib/ai';

export interface AITutorDrawerProps {
  open: boolean;
  onClose: () => void;
  subject: Subject;
  question: Question;
  userAnswer?: string;
  grade?: number;
}

const QUICK_PROMPTS = [
  '为什么是这个答案？',
  '给我一点提示',
  '举个生活例子',
];

export function AITutorDrawer({
  open,
  onClose,
  subject,
  question,
  userAnswer,
  grade,
}: AITutorDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<AIExplainResponse | null>(null);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<Array<{ q: string; a: AIExplainResponse }>>([]);
  const config = getAIConfig();

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setHistory([]);
    setInput('');
    explainQuestion({ subject, question, userAnswer, grade })
      .then((res) => {
        if (active) setResponse(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, subject, question, userAnswer, grade]);

  if (!open) return null;

  const ask = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    try {
      const res = await followUpQuestion({
        subject,
        question,
        userQuestion: trimmed,
        userAnswer,
      });
      setHistory((prev) => [...prev, { q: trimmed, a: res }]);
      setInput('');
    } finally {
      setLoading(false);
    }
  };

  const askSimilar = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await generateSimilarPractice({ subject, question });
      setHistory((prev) => [...prev, { q: '帮我举一反三', a: res }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'var(--gem)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 3px 0 var(--gem-dark)',
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 17 }}>沪小伴 · AI 助教</div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {config.mode === 'remote'
                  ? '已连接远端 AI 代理'
                  : '本地启发式助教模式（离线可用）'}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn-3d btn-ghost btn-3d-sm"
            onClick={onClose}
            aria-label="关闭助教弹窗"
          >
            <X size={16} />
          </button>
        </div>

        <div
          className="card-compact"
          style={{
            background: '#F8F4EA',
            border: '2px solid var(--border)',
            marginBottom: 14,
            fontSize: 14,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>当前题目</div>
          <div>{question.prompt}</div>
        </div>

        {loading && !response ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--ink-muted)' }}>
            小助教正在思考讲解思路…
          </div>
        ) : response ? (
          <div
            className="card-compact"
            style={{
              background: '#FFFFFF',
              border: '2px solid #C8BBF9',
              marginBottom: 14,
            }}
          >
            <div style={{ fontWeight: 800, color: 'var(--gem-dark)', marginBottom: 6 }}>
              {response.title}
            </div>
            <div style={{ whiteSpace: 'pre-line', fontSize: 14.5, lineHeight: 1.65 }}>
              {response.reply}
            </div>
            {response.tips.length > 0 && (
              <div className="tip-box" style={{ marginTop: 12 }}>
                <div style={{ fontWeight: 800, marginBottom: 4, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <Lightbulb size={15} />
                  小贴士
                </div>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {response.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
            {response.notice && (
              <div style={{ fontSize: 11, color: 'var(--ink-soft)', marginTop: 10 }}>
                {response.notice}
              </div>
            )}
          </div>
        ) : null}

        {history.map((item, idx) => (
          <div key={idx} style={{ marginBottom: 12 }}>
            <div
              style={{
                display: 'inline-block',
                padding: '7px 12px',
                borderRadius: 12,
                background: '#E8F3FF',
                color: '#1563BC',
                fontWeight: 700,
                fontSize: 13,
                marginBottom: 6,
              }}
            >
              我问：{item.q}
            </div>
            <div
              className="card-compact"
              style={{
                background: '#FFFFFF',
                border: '2px solid var(--border)',
                fontSize: 14,
                whiteSpace: 'pre-line',
              }}
            >
              <div style={{ fontWeight: 800, marginBottom: 4 }}>{item.a.title}</div>
              {item.a.reply}
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              className="btn-3d btn-ghost btn-3d-sm"
              onClick={() => ask(q)}
              disabled={loading}
            >
              {q}
            </button>
          ))}
          <button
            type="button"
            className="btn-3d btn-gem btn-3d-sm"
            onClick={askSimilar}
            disabled={loading}
          >
            <Sparkles size={13} />
            举一反三
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input
            className="text-input"
            placeholder="还有哪里不明白？继续问小助教…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="btn-3d btn-primary"
            disabled={loading || !input.trim()}
            style={{ flexShrink: 0 }}
          >
            <Send size={16} />
            发送
          </button>
        </form>
      </div>
    </div>
  );
}
