import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CardDeckProps {
  slides: React.ReactNode[];
  index: number;
  onChange: (idx: number) => void;
  labels?: string[];
  showArrows?: boolean;
  footerExtra?: React.ReactNode;
  allowSwipe?: boolean;
  className?: string;
}

export const CardDeck: React.FC<CardDeckProps> = ({
  slides,
  index,
  onChange,
  labels,
  showArrows = true,
  footerExtra,
  allowSwipe = true,
  className = '',
}) => {
  const total = slides.length;
  const safeIdx = Math.max(0, Math.min(index, Math.max(0, total - 1)));
  const pointerStart = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const goPrev = () => {
    if (safeIdx > 0) onChange(safeIdx - 1);
  };

  const goNext = () => {
    if (safeIdx < total - 1) onChange(safeIdx + 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        if (safeIdx > 0) {
          e.preventDefault();
          onChange(safeIdx - 1);
        }
      } else if (e.key === 'ArrowRight') {
        if (safeIdx < total - 1) {
          e.preventDefault();
          onChange(safeIdx + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIdx, total, onChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowSwipe) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button, input, textarea, select, a, [data-no-swipe="true"]')) {
      return;
    }
    pointerStart.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowSwipe || !pointerStart.current.active) return;
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    pointerStart.current.active = false;

    // Trigger page flip only on a clear horizontal swipe
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && safeIdx < total - 1) {
        onChange(safeIdx + 1);
      } else if (dx > 0 && safeIdx > 0) {
        onChange(safeIdx - 1);
      }
    }
  };

  const handlePointerCancel = () => {
    pointerStart.current.active = false;
  };

  if (total === 0) return null;

  return (
    <div className={`deck-shell ${className}`}>
      <div
        className="deck-viewport"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <div
          className="deck-track"
          style={{
            transform: `translate3d(-${safeIdx * 100}%, 0, 0)`,
          }}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              className={`deck-slide ${i === safeIdx ? 'is-active' : 'is-inactive'}`}
              data-active={i === safeIdx ? 'true' : 'false'}
              aria-hidden={i !== safeIdx}
            >
              <div className="deck-slide-inner">{slide}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="deck-footer" data-no-swipe="true">
        {showArrows ? (
          <button
            type="button"
            className="btn-3d btn-ghost deck-nav-btn"
            onClick={goPrev}
            disabled={safeIdx === 0}
            aria-label="上一页"
          >
            <ChevronLeft size={20} strokeWidth={2.8} />
            <span>上一页</span>
          </button>
        ) : (
          <div />
        )}

        <div className="deck-dots-wrap">
          <div className="deck-dots" role="tablist" aria-label="页面进度">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === safeIdx}
                aria-label={labels?.[i] ? `${labels[i]}（第${i + 1}页）` : `第 ${i + 1} 页`}
                className={`deck-dot ${i === safeIdx ? 'active' : i < safeIdx ? 'done' : ''}`}
                onClick={() => onChange(i)}
              />
            ))}
          </div>
          <div className="deck-page-label">
            {labels?.[safeIdx] ? `${labels[safeIdx]} · ` : ''}
            {safeIdx + 1} / {total}
          </div>
        </div>

        <div className="deck-footer-right">
          {footerExtra}
          {showArrows && (
            <button
              type="button"
              className={`btn-3d deck-nav-btn ${safeIdx < total - 1 ? 'btn-primary' : 'btn-ghost'}`}
              onClick={goNext}
              disabled={safeIdx >= total - 1}
              aria-label="下一页"
            >
              <span>下一页</span>
              <ChevronRight size={20} strokeWidth={2.8} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CardDeck;
