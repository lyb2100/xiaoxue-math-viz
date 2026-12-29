import React, { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';

export interface VizDrawerProps {
  open: boolean;
  title: string;
  href: string;
  onClose: () => void;
}

export const VizDrawer: React.FC<VizDrawerProps> = ({ open, title, href, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="viz-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div className="viz-drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="viz-drawer-header">
          <div className="viz-drawer-title-wrap">
            <span className="viz-drawer-badge">互动实验</span>
            <h2 className="viz-drawer-title">{title}</h2>
          </div>

          <div className="viz-drawer-actions">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d btn-ghost btn-3d-sm viz-drawer-ext"
            >
              <ExternalLink size={16} />
              <span>新窗口全屏打开</span>
            </a>
            <button
              type="button"
              className="btn-3d btn-danger viz-drawer-close"
              onClick={onClose}
            >
              <X size={20} strokeWidth={2.8} />
              <span>关闭返回课程</span>
            </button>
          </div>
        </div>

        <div className="viz-drawer-body">
          <iframe
            src={href}
            title={title}
            className="viz-drawer-iframe"
            allow="fullscreen"
          />
        </div>
      </div>
    </div>
  );
};

export default VizDrawer;
