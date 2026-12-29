import React from 'react';
import { BookOpen, Calculator, FlaskConical, Headphones } from 'lucide-react';
import type { Subject } from '../core/types';
import { SUBJECT_META } from '../data';

export function SubjectIcon({
  subject,
  size = 20,
  className = '',
}: {
  subject: Subject;
  size?: number;
  className?: string;
}) {
  switch (subject) {
    case 'chinese':
      return <BookOpen size={size} className={className} />;
    case 'math':
      return <Calculator size={size} className={className} />;
    case 'english':
      return <Headphones size={size} className={className} />;
    case 'science':
      return <FlaskConical size={size} className={className} />;
  }
}

export function SubjectPill({
  subject,
  showIcon = true,
}: {
  subject: Subject;
  showIcon?: boolean;
}) {
  const meta = SUBJECT_META[subject];
  return (
    <span
      className="pill"
      style={{
        background: meta.colorSoft,
        color: meta.colorDark,
        border: `1.5px solid ${meta.color}40`,
      }}
    >
      {showIcon && <SubjectIcon subject={subject} size={13} />}
      {meta.name}
    </span>
  );
}

export function ProgressRing({
  value,
  max,
  size = 48,
  strokeWidth = 5,
  color = '#2589F5',
  trackColor = '#E7DECB',
  label,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
}) {
  const safeMax = Math.max(1, max);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'inline-grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.3s ease' }}
        />
      </svg>
      <span
        style={{
          position: 'absolute',
          fontSize: size <= 44 ? 10 : 12,
          fontWeight: 800,
          color: '#2B2620',
        }}
      >
        {label ?? `${value}/${max}`}
      </span>
    </div>
  );
}

export interface TactileButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'gem' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function TactileButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: TactileButtonProps) {
  const sizeClass = size === 'sm' ? 'btn-3d-sm' : size === 'lg' ? 'btn-3d-lg' : '';
  return (
    <button
      type="button"
      className={`btn-3d btn-${variant} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  emoji = '🌱',
  title,
  description,
  action,
}: {
  emoji?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="card"
      style={{
        textAlign: 'center',
        padding: '36px 20px',
        background: 'var(--surface-warm)',
      }}
    >
      <div style={{ fontSize: 42, marginBottom: 8 }}>{emoji}</div>
      <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>{title}</div>
      <div className="muted" style={{ fontSize: 14, maxWidth: 420, margin: '0 auto 16px' }}>
        {description}
      </div>
      {action}
    </div>
  );
}
