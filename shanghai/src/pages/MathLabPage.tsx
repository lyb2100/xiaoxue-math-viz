import React, { useMemo, useState } from 'react';
import { ExternalLink, Eye, RotateCcw, Search } from 'lucide-react';
import type { Grade, MathVizStatus, VizZone } from '../core/types';
import { MATH_VIZ_MAP, ZONE_META } from '../data';
import { MascotCompanion } from '../components/MascotCompanion';
import { EmptyState } from '../components/SubjectBadge';
import { VizDrawer } from '../components/VizDrawer';

export interface MathLabPageProps {
  onTrackMathViz: () => void;
}

const STATUS_META: Record<MathVizStatus, { label: string; color: string; bg: string }> = {
  mapped: { label: '已映射', color: '#147A48', bg: '#E5F7EE' },
  partial: { label: '部分覆盖', color: '#C66E08', bg: '#FFF3E2' },
  missing: { label: '待补充', color: '#847660', bg: '#F4EFE3' },
};

export function MathLabPage({ onTrackMathViz }: MathLabPageProps) {
  const [gradeFilter, setGradeFilter] = useState<'all' | Grade>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | MathVizStatus>('all');
  const [zoneFilter, setZoneFilter] = useState<'all' | VizZone>('all');
  const [query, setQuery] = useState('');
  const [drawerViz, setDrawerViz] = useState<{ title: string; href: string } | null>(null);

  const stats = useMemo(() => {
    const all = MATH_VIZ_MAP.mappings;
    return {
      total: all.length,
      mapped: all.filter((m) => m.status === 'mapped').length,
      partial: all.filter((m) => m.status === 'partial').length,
      missing: all.filter((m) => m.status === 'missing').length,
    };
  }, []);

  const hasActiveFilter =
    gradeFilter !== 'all' || statusFilter !== 'all' || zoneFilter !== 'all' || query.trim() !== '';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MATH_VIZ_MAP.mappings.filter((item) => {
      if (gradeFilter !== 'all' && item.grade !== gradeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (zoneFilter !== 'all') {
        if (!item.links.some((l) => l.zone === zoneFilter)) return false;
      }
      if (q) {
        const hay = `${item.topicTitle} ${item.unitTitle} ${item.links
          .map((l) => l.label)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [gradeFilter, statusFilter, zoneFilter, query]);

  const openViz = (title: string, href: string) => {
    onTrackMathViz();
    setDrawerViz({ title, href });
  };

  return (
    <div>
      <div
        className="page-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">数学可视化实验室</h1>
          <p className="page-subtitle">
            {MATH_VIZ_MAP.edition} · {stats.total} 条知识点，点一下同屏动手玩
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <MascotCompanion size="sm" mood="idle" message="点任意实验就能同屏打开哦！" />
          <a href="../目录.html" className="btn-3d btn-ghost btn-3d-sm">
            <ExternalLink size={14} />
            数学总目录
          </a>
        </div>
      </div>

      {/* Compact Overview Pills */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div className="card card-compact" style={{ padding: '10px 14px' }}>
          <div className="muted" style={{ fontSize: 11.5, fontWeight: 700 }}>知识点总数</div>
          <div style={{ fontSize: 22, fontWeight: 900 }}>{stats.total}</div>
        </div>
        <div className="card card-compact" style={{ padding: '10px 14px', background: '#E5F7EE', borderColor: '#9CDCB9' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#147A48' }}>已映射</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#147A48' }}>{stats.mapped}</div>
        </div>
        <div className="card card-compact" style={{ padding: '10px 14px', background: '#FFF3E2', borderColor: '#F5CB90' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#C66E08' }}>部分覆盖</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#C66E08' }}>{stats.partial}</div>
        </div>
        <div className="card card-compact" style={{ padding: '10px 14px', background: '#F4EFE3' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#847660' }}>待补充</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#6E6355' }}>{stats.missing}</div>
        </div>
      </div>

      {/* Compact iPad-friendly Filters */}
      <div
        className="card card-compact"
        style={{
          marginBottom: 16,
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search
              size={15}
              color="#978B7A"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="text-input"
              style={{ paddingLeft: 36, minHeight: 40, fontSize: 14 }}
              placeholder="搜索知识点、单元或实验名称（如：分数、周长、凑24点）…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              className="btn-3d btn-ghost btn-3d-sm"
              onClick={() => {
                setGradeFilter('all');
                setStatusFilter('all');
                setZoneFilter('all');
                setQuery('');
              }}
            >
              <RotateCcw size={13} />
              重置筛选
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="seg-row" style={{ gap: 6 }}>
            <button
              type="button"
              className={`seg-btn ${gradeFilter === 'all' ? 'active' : ''}`}
              style={{ padding: '5px 10px', fontSize: 12.5 }}
              onClick={() => setGradeFilter('all')}
            >
              全部年级
            </button>
            {([1, 2, 3, 4, 5] as Grade[]).map((g) => (
              <button
                key={g}
                type="button"
                className={`seg-btn ${gradeFilter === g ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 12.5 }}
                onClick={() => setGradeFilter(g)}
              >
                {g}年级
              </button>
            ))}
          </div>

          <div style={{ width: 4 }} />

          <div className="seg-row" style={{ gap: 6 }}>
            {(['all', 'mapped', 'partial', 'missing'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`seg-btn ${statusFilter === st ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 12.5 }}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'all' ? '全部状态' : STATUS_META[st].label}
              </button>
            ))}
          </div>

          <div style={{ width: 4 }} />

          <div className="seg-row" style={{ gap: 6 }}>
            {(['all', 'ordinary', 'boost', 'game'] as const).map((z) => (
              <button
                key={z}
                type="button"
                className={`seg-btn ${zoneFilter === z ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 12.5 }}
                onClick={() => setZoneFilter(z)}
              >
                {z === 'all' ? '全部分区' : ZONE_META[z].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="muted" style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
        共匹配 {filtered.length} / {stats.total} 个知识点
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          emoji="🔍"
          title="没有找到匹配的知识点"
          description="试试放宽年级、状态或分区筛选条件，或更换关键词。"
        />
      ) : (
        <div className="grid-2">
          {filtered.map((item) => {
            const st = STATUS_META[item.status];
            return (
              <div
                key={item.topicId}
                className="card card-compact"
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>{item.topicTitle}</div>
                    <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                      {item.grade}年级{item.semester === 1 ? '上' : '下'}册 · {item.unitTitle}
                    </div>
                  </div>
                  <span className="pill" style={{ background: st.bg, color: st.color }}>
                    {st.label}
                  </span>
                </div>

                {item.links.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {item.links.map((link) => {
                      const z = ZONE_META[link.zone];
                      return (
                        <div
                          key={`${item.topicId}-${link.href}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: 12,
                            overflow: 'hidden',
                            border: `1.5px solid ${z.color}45`,
                            boxShadow: `0 2px 0 ${z.color}28`,
                            background: z.bg,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => openViz(`${item.topicTitle} · ${link.label}`, link.href)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              padding: '7px 11px',
                              border: 'none',
                              background: 'transparent',
                              color: z.color,
                              fontWeight: 800,
                              fontSize: 13,
                              cursor: 'pointer',
                            }}
                          >
                            <Eye size={13} />
                            <span>{link.label}</span>
                            <span style={{ fontSize: 10.5, opacity: 0.8 }}>({z.label})</span>
                          </button>
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noreferrer"
                            onClick={onTrackMathViz}
                            title="新窗口全屏打开"
                            aria-label={`新窗口全屏打开 ${link.label}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '7px 9px',
                              borderLeft: `1.5px solid ${z.color}30`,
                              color: z.color,
                            }}
                          >
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    暂未匹配到交互页面，后续待补充。
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <VizDrawer
        open={Boolean(drawerViz)}
        title={drawerViz?.title ?? ''}
        href={drawerViz?.href ?? ''}
        onClose={() => setDrawerViz(null)}
      />
    </div>
  );
}
