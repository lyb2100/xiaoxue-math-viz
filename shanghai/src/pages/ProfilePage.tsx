import React, { useRef, useState } from 'react';
import {
  Download,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Volume2,
} from 'lucide-react';
import type { AppState, ChildProfile, Grade, Semester } from '../core/types';
import {
  exportBackupJson,
  mergeAppStates,
  parseAndValidateBackup,
} from '../core/storage';
import { getAIConfig } from '../lib/ai';
import { AVATAR_OPTIONS } from '../data';
import { TTSBar } from '../components/TTSBar';
import { TactileButton } from '../components/SubjectBadge';

export interface ProfilePageProps {
  state: AppState;
  activeProfile: ChildProfile;
  speechRate: number;
  onChangeSpeechRate: (rate: number) => void;
  onAddProfile: (input: { name: string; avatar: string; grade: Grade; semester: Semester }) => void;
  onSwitchProfile: (profileId: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onImportState: (merged: AppState, message: string) => void;
}

export function ProfilePage({
  state,
  activeProfile,
  speechRate,
  onChangeSpeechRate,
  onAddProfile,
  onSwitchProfile,
  onDeleteProfile,
  onImportState,
}: ProfilePageProps) {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATAR_OPTIONS[1]);
  const [grade, setGrade] = useState<Grade>(3);
  const [semester, setSemester] = useState<Semester>(1);
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const aiConfig = getAIConfig();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddProfile({ name: trimmed, avatar, grade, semester });
    setName('');
    setStatusMsg({ ok: true, text: `已创建并切换至「${trimmed}」的学习档案` });
  };

  const handleExport = () => {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `huxiaoban-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ ok: true, text: '备份 JSON 已下载到本地。' });
  };

  const applyImportJson = (raw: string) => {
    const parsed = parseAndValidateBackup(raw);
    if (!parsed.ok) {
      setStatusMsg({ ok: false, text: parsed.error });
      return;
    }
    const merged = mergeAppStates(state, parsed.state);
    const msg = `导入成功：新增 ${merged.addedProfiles} 个档案，合并 ${merged.mergedProfiles} 个已有档案。`;
    onImportState(merged.state, msg);
    setStatusMsg({ ok: true, text: msg });
    setImportText('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyImportJson(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">档案与设置</h1>
          <p className="page-subtitle">
            多孩子学习档案管理、JSON 本地备份导出/导入、语音朗读测试与 AI 助教说明
          </p>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`feedback-box ${statusMsg.ok ? 'ok' : 'err'}`}
          style={{ marginTop: 0, marginBottom: 16 }}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Profile List */}
      <section className="card" style={{ marginBottom: 18 }}>
        <h2 className="section-title">👨‍👩‍👧 孩子学习档案（{state.profiles.length}）</h2>
        <div className="grid-2" style={{ marginBottom: 18 }}>
          {state.profiles.map((p) => {
            const isActive = p.id === activeProfile.id;
            return (
              <div
                key={p.id}
                className="card-compact"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  border: `2px solid ${isActive ? 'var(--math)' : 'var(--border)'}`,
                  background: isActive ? 'var(--math-soft)' : 'var(--surface-warm)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div className="avatar-circle lg">{p.avatar}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 900, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {p.name}
                      {isActive && <span className="pill pill-done">当前使用</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {p.grade}年级{p.semester === 1 ? '上' : '下'}册 · {p.xp} XP · {p.gems} 💎 · 连续 {p.streak} 天
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  {!isActive && (
                    <TactileButton
                      variant="primary"
                      size="sm"
                      onClick={() => onSwitchProfile(p.id)}
                    >
                      <UserCheck size={14} />
                      切换
                    </TactileButton>
                  )}
                  <TactileButton
                    variant="ghost"
                    size="sm"
                    onClick={() => onDeleteProfile(p.id)}
                    title={state.profiles.length <= 1 ? '重置为默认档案' : '删除档案'}
                  >
                    <Trash2 size={14} color="#B53225" />
                  </TactileButton>
                </div>
              </div>
            );
          })}
        </div>

        {/* Create new profile */}
        <form
          onSubmit={handleCreate}
          style={{
            padding: 16,
            borderRadius: 16,
            background: '#F7F2E7',
            border: '2px dashed var(--border-strong)',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 10 }}>
            新建学习档案
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            {AVATAR_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setAvatar(emoji)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  border: `2px solid ${avatar === emoji ? 'var(--math)' : 'var(--border)'}`,
                  background: avatar === emoji ? 'var(--math-soft)' : '#FFFFFF',
                  fontSize: 18,
                  cursor: 'pointer',
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              className="text-input"
              style={{ flex: '1 1 180px' }}
              placeholder="输入孩子昵称（如：朵朵）"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <select
              className="text-input"
              style={{ width: 110 }}
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value) as Grade)}
            >
              {[1, 2, 3, 4, 5].map((g) => (
                <option key={g} value={g}>
                  {g}年级
                </option>
              ))}
            </select>
            <select
              className="text-input"
              style={{ width: 96 }}
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value) as Semester)}
            >
              <option value={1}>上册</option>
              <option value={2}>下册</option>
            </select>
            <button type="submit" className="btn-3d btn-success" disabled={!name.trim()}>
              <Plus size={16} />
              创建并切换
            </button>
          </div>
        </form>
      </section>

      <div className="grid-2">
        {/* Backup Export / Import */}
        <section className="card">
          <h2 className="section-title">💾 学习数据备份（JSON）</h2>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>
            所有学习进度都保存在本机浏览器 `localStorage` 中，导出备份可在平板/电脑间安全合并恢复。
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <TactileButton variant="primary" size="sm" onClick={handleExport}>
              <Download size={15} />
              导出 JSON 备份
            </TactileButton>
            <TactileButton
              variant="ghost"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={15} />
              选择备份文件导入
            </TactileButton>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>
          <textarea
            className="text-input"
            rows={4}
            placeholder="也可以直接在这里粘贴备份 JSON 内容后点击导入…"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            style={{ fontSize: 12.5, marginBottom: 10, resize: 'vertical' }}
          />
          <TactileButton
            variant="success"
            size="sm"
            disabled={!importText.trim()}
            onClick={() => applyImportJson(importText)}
          >
            合并导入粘贴的 JSON
          </TactileButton>
        </section>

        {/* TTS & AI Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card">
            <h2 className="section-title">
              <Volume2 size={18} />
              语音朗读（TTS）语速测试
            </h2>
            <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
              当前偏好语速：<strong>{speechRate === 0.7 ? '0.7x 慢速跟读' : '1.0x 正常语速'}</strong>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <TTSBar
                text="你好，欢迎来到沪小伴！我们一起快乐学习吧。"
                lang="zh-CN"
                rate={speechRate}
                onRateChange={onChangeSpeechRate}
                label="试听中文"
              />
              <TTSBar
                text="Hello! Nice to meet you. Let's read a fun story together!"
                lang="en-US"
                rate={speechRate}
                label="试听英语"
              />
            </div>
          </section>

          <section className="card">
            <h2 className="section-title">
              <Sparkles size={18} color="#573AC4" />
              AI 助教运行模式说明
            </h2>
            <div
              className="pill"
              style={{
                background: aiConfig.mode === 'remote' ? '#E5F7EE' : '#F3F0FF',
                color: aiConfig.mode === 'remote' ? '#147A48' : '#573AC4',
                marginBottom: 8,
              }}
            >
              当前模式：{aiConfig.mode === 'remote' ? '远端 AI 代理' : '本地启发式助教（离线可用）'}
            </div>
            <p className="muted" style={{ fontSize: 13, margin: 0, lineHeight: 1.6 }}>
              平台绝不在前端硬编码任何 API Key。默认使用内置启发式讲解与追问，完全离线可用；如需接入大模型实时生成变式题与对话辅导，可在部署时配置环境变量 <code>VITE_AI_API_ENDPOINT</code> 指向后端代理服务。
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
