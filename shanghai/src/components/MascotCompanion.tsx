import React from 'react';
import { Volume2 } from 'lucide-react';

export type MascotMood = 'idle' | 'happy' | 'thinking' | 'encourage' | 'rest';

export interface MascotCompanionProps {
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  onSpeak?: () => void;
  className?: string;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg', number> = {
  sm: 72,
  md: 112,
  lg: 152,
};

export const MascotCompanion: React.FC<MascotCompanionProps> = ({
  mood = 'idle',
  message,
  size = 'md',
  onSpeak,
  className = '',
}) => {
  const px = SIZE_MAP[size];

  return (
    <div className={`mascot-wrap mascot-size-${size} mascot-mood-${mood} ${className}`}>
      <div
        className="mascot-figure"
        style={{ width: px, height: px }}
        role="img"
        aria-label={`小熊猫伙伴果果，当前状态：${mood}`}
      >
        <svg viewBox="0 0 160 160" width="100%" height="100%" className="mascot-svg">
          <defs>
            <linearGradient id="rpFur" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e87e3c" />
              <stop offset="100%" stopColor="#c95b2b" />
            </linearGradient>
            <linearGradient id="rpTail" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d96b30" />
              <stop offset="100%" stopColor="#a8431e" />
            </linearGradient>
          </defs>

          {/* Soft ground shadow */}
          <ellipse cx="80" cy="147" rx="40" ry="7" fill="#d9ccb4" opacity="0.55" className="mascot-shadow" />

          {/* Mood background sparkles / hearts / moon / question */}
          {mood === 'happy' && (
            <g className="mascot-sparkles">
              <path
                d="M28 38 L31 30 L34 38 L42 41 L34 44 L31 52 L28 44 L20 41 Z"
                fill="#f4b218"
                className="mascot-sparkle-1"
              />
              <path
                d="M130 34 L132 28 L134 34 L140 36 L134 38 L132 44 L130 38 L124 36 Z"
                fill="#ff7eb6"
                className="mascot-sparkle-2"
              />
              <circle cx="142" cy="64" r="4" fill="#2589f5" className="mascot-sparkle-3" />
              <circle cx="20" cy="68" r="3.5" fill="#20a464" className="mascot-sparkle-2" />
            </g>
          )}

          {mood === 'thinking' && (
            <g className="mascot-think-bubble">
              <circle cx="122" cy="46" r="3.5" fill="#fff" stroke="#2589f5" strokeWidth="2" />
              <circle cx="131" cy="36" r="5" fill="#fff" stroke="#2589f5" strokeWidth="2" />
              <circle cx="140" cy="20" r="14" fill="#e8f3ff" stroke="#2589f5" strokeWidth="2.4" />
              <text
                x="140"
                y="26"
                textAnchor="middle"
                fontSize="18"
                fontWeight="900"
                fill="#1563bc"
                fontFamily="system-ui, sans-serif"
              >
                ?
              </text>
            </g>
          )}

          {mood === 'encourage' && (
            <g className="mascot-hearts">
              <path
                d="M28 52 C28 47 22 44 19 49 C16 44 10 47 10 52 C10 58 19 63 19 63 C19 63 28 58 28 52 Z"
                fill="#ff6b81"
                className="mascot-heart-1"
              />
              <path
                d="M148 44 C148 40 143 38 140 42 C137 38 132 40 132 44 C132 49 140 53 140 53 C140 53 148 49 148 44 Z"
                fill="#ff9f43"
                className="mascot-heart-2"
              />
            </g>
          )}

          {mood === 'rest' && (
            <g className="mascot-zzz-group">
              <path
                d="M24 22 A11 11 0 1 0 38 36 A8.5 8.5 0 1 1 24 22 Z"
                fill="#f4b218"
                className="mascot-moon"
              />
              <text x="120" y="34" fontSize="14" fontWeight="900" fill="#7c5cfa" className="mascot-z-1">
                z
              </text>
              <text x="131" y="23" fontSize="17" fontWeight="900" fill="#7c5cfa" className="mascot-z-2">
                Z
              </text>
              <text x="143" y="14" fontSize="13" fontWeight="900" fill="#a78bfa" className="mascot-z-3">
                z
              </text>
            </g>
          )}

          {/* Main animated body group */}
          <g className="mascot-body-rig">
            {/* Fluffy striped tail behind body */}
            <g className="mascot-tail">
              <path
                d="M100 126 C126 124, 146 106, 144 84 C142 66, 126 62, 120 76 C115 88, 114 106, 94 114 Z"
                fill="url(#rpTail)"
              />
              {/* Tail stripes */}
              <path d="M114 116 C120 110, 124 106, 129 109 C125 116, 121 120, 114 116 Z" fill="#fff2de" opacity="0.88" />
              <path d="M122 100 C129 94, 134 91, 140 96 C135 103, 130 105, 122 100 Z" fill="#fff2de" opacity="0.88" />
              <path d="M123 82 C130 78, 136 77, 141 82 C136 87, 130 88, 123 82 Z" fill="#6d2d18" opacity="0.72" />
              <circle cx="136" cy="74" r="7" fill="#fff4e3" />
            </g>

            {/* Little feet */}
            <ellipse cx="64" cy="141" rx="13" ry="8" fill="#5e2a17" />
            <ellipse cx="96" cy="141" rx="13" ry="8" fill="#5e2a17" />

            {/* Plump torso */}
            <ellipse cx="80" cy="119" rx="34" ry="26" fill="url(#rpFur)" />
            {/* Dark red-brown belly patch */}
            <ellipse cx="80" cy="123" rx="22" ry="18" fill="#6b2f1a" />
            {/* Cream scarf / collar */}
            <path d="M54 102 Q80 114 106 102 Q96 112 80 114 Q64 112 54 102 Z" fill="#fff7e8" />
            <rect x="61" y="101" width="38" height="8" rx="4" fill="#2589f5" />
            <circle cx="80" cy="109" r="5" fill="#f4b218" />

            {/* Left paw */}
            <ellipse cx="47" cy="118" rx="10" ry="13" transform="rotate(24 47 118)" fill="#5e2a17" />

            {/* Right paw (waves on encourage!) */}
            <g className="mascot-paw-wave">
              <ellipse cx="113" cy="118" rx="10" ry="13" transform="rotate(-24 113 118)" fill="#5e2a17" />
              <circle cx="116" cy="112" r="4.5" fill="#8b4226" opacity="0.4" />
            </g>

            {/* Head group (tilts on thinking) */}
            <g className="mascot-head">
              {/* Ears */}
              <g className="mascot-ears">
                <circle cx="48" cy="48" r="17" fill="#c95b2b" />
                <circle cx="48" cy="48" r="11" fill="#fff8ef" />
                <circle cx="50" cy="50" r="6" fill="#8b3719" />

                <circle cx="112" cy="48" r="17" fill="#c95b2b" />
                <circle cx="112" cy="48" r="11" fill="#fff8ef" />
                <circle cx="110" cy="50" r="6" fill="#8b3719" />
              </g>

              {/* Main head */}
              <ellipse cx="80" cy="76" rx="40" ry="34" fill="url(#rpFur)" />
              {/* Cute forehead tuft */}
              <path d="M68 44 C73 34, 87 34, 92 44 C86 42, 74 42, 68 44 Z" fill="#e87e3c" />

              {/* White eyebrows */}
              <ellipse cx="62" cy="60" rx="8.5" ry="4" transform="rotate(-12 62 60)" fill="#fff8ef" />
              <ellipse cx="98" cy="60" rx="8.5" ry="4" transform="rotate(12 98 60)" fill="#fff8ef" />

              {/* White cheek patches */}
              <ellipse cx="55" cy="83" rx="15" ry="12" fill="#fff8ef" />
              <ellipse cx="105" cy="83" rx="15" ry="12" fill="#fff8ef" />

              {/* Tear stripe accent */}
              <path d="M61 82 Q60 92 64 96" stroke="#8b3719" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55" />
              <path d="M99 82 Q100 92 96 96" stroke="#8b3719" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55" />

              {/* White muzzle */}
              <ellipse cx="80" cy="88" rx="16" ry="13" fill="#fff8ef" />

              {/* Blush */}
              <ellipse cx="48" cy="85" rx="6.5" ry="3.8" fill="#ff9ca3" opacity="0.72" />
              <ellipse cx="112" cy="85" rx="6.5" ry="3.8" fill="#ff9ca3" opacity="0.72" />

              {/* Eyes by mood */}
              {mood === 'happy' ? (
                <g className="mascot-eyes-happy">
                  <path d="M55 75 Q62 67 69 75" fill="none" stroke="#3a2318" strokeWidth="4.2" strokeLinecap="round" />
                  <path d="M91 75 Q98 67 105 75" fill="none" stroke="#3a2318" strokeWidth="4.2" strokeLinecap="round" />
                </g>
              ) : mood === 'rest' ? (
                <g className="mascot-eyes-rest">
                  <path d="M55 74 Q62 80 69 74" fill="none" stroke="#3a2318" strokeWidth="3.5" strokeLinecap="round" />
                  <path d="M91 74 Q98 80 105 74" fill="none" stroke="#3a2318" strokeWidth="3.5" strokeLinecap="round" />
                </g>
              ) : (
                <g className="mascot-eyes-blink">
                  <circle cx={mood === 'thinking' ? 64 : 62} cy="73" r="7.5" fill="#3a2318" />
                  <circle cx={mood === 'thinking' ? 62 : 59.5} cy="70.2" r="2.6" fill="#fff" />
                  <circle cx={mood === 'thinking' ? 66 : 64} cy="76" r="1.2" fill="#fff" />

                  <circle cx={mood === 'thinking' ? 100 : 98} cy="73" r="7.5" fill="#3a2318" />
                  <circle cx={mood === 'thinking' ? 98 : 95.5} cy="70.2" r="2.6" fill="#fff" />
                  <circle cx={mood === 'thinking' ? 102 : 100} cy="76" r="1.2" fill="#fff" />
                </g>
              )}

              {/* Nose */}
              <path
                d="M74.5 83.2 C74.5 80.2, 85.5 80.2, 85.5 83.2 C85.5 86.2, 80 88.5, 80 88.5 C80 88.5, 74.5 86.2, 74.5 83.2 Z"
                fill="#46281c"
              />
              <ellipse cx="78.2" cy="82.2" rx="1.8" ry="1" fill="#fff" opacity="0.55" />

              {/* Mouth by mood */}
              {mood === 'happy' ? (
                <path
                  d="M71 91 Q80 102 89 91 Z"
                  fill="#e26b6b"
                  stroke="#46281c"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              ) : mood === 'thinking' ? (
                <path d="M75 93 Q80 91 84 94" fill="none" stroke="#46281c" strokeWidth="2.8" strokeLinecap="round" />
              ) : mood === 'rest' ? (
                <circle cx="80" cy="94" r="3.2" fill="#e28b8b" stroke="#46281c" strokeWidth="2" />
              ) : (
                <path
                  d="M72 91.5 Q80 98.5 88 91.5"
                  fill="none"
                  stroke="#46281c"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}
            </g>
          </g>
        </svg>
      </div>

      {message && (
        <div className="mascot-bubble">
          <div className="mascot-bubble-text">{message}</div>
          {onSpeak && (
            <button
              type="button"
              className="mascot-speak-btn"
              onClick={onSpeak}
              aria-label="朗读果果说的话"
              title="听果果读一遍"
            >
              <Volume2 size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MascotCompanion;
