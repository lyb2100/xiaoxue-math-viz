import React, { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2, VolumeX } from 'lucide-react';
import {
  isTTSSupported,
  pauseTTS,
  resumeTTS,
  speak,
  stopTTS,
  type TTSLang,
} from '../lib/tts';

export interface TTSBarProps {
  text?: string;
  lang?: TTSLang;
  rate: number;
  onRateChange?: (rate: number) => void;
  onPlay?: () => void;
  compact?: boolean;
  label?: string;
}

export function TTSBar({
  text,
  lang = 'zh-CN',
  rate,
  onRateChange,
  onPlay,
  compact = false,
  label = '朗读',
}: TTSBarProps) {
  const [supported] = useState(() => isTTSSupported());
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopTTS();
    };
  }, []);

  const handlePlay = () => {
    if (!text?.trim()) return;
    setNotice(null);
    if (paused) {
      resumeTTS();
      setPaused(false);
      setSpeaking(true);
      return;
    }
    const res = speak(text, {
      lang,
      rate,
      onStart: () => {
        setSpeaking(true);
        setPaused(false);
      },
      onEnd: () => {
        setSpeaking(false);
        setPaused(false);
      },
      onError: (msg) => {
        setSpeaking(false);
        setPaused(false);
        setNotice(msg);
      },
    });
    if (!res.ok) {
      setNotice(res.message ?? '当前浏览器暂不支持语音朗读');
    } else {
      onPlay?.();
    }
  };

  const handlePause = () => {
    pauseTTS();
    setPaused(true);
  };

  const handleStop = () => {
    stopTTS();
    setSpeaking(false);
    setPaused(false);
  };

  if (!supported) {
    return (
      <div
        className="pill pill-muted"
        style={{ gap: 6, padding: '6px 12px', fontSize: 12 }}
        title="当前环境不支持 Web Speech API"
      >
        <VolumeX size={14} />
        当前浏览器不支持语音朗读，可直接文字跟读
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          padding: compact ? '6px 10px' : '8px 12px',
          borderRadius: 14,
          background: '#FFF7E8',
          border: '2px solid #F3D5A3',
        }}
      >
        <Volume2 size={16} color="#C66E08" />
        <button
          type="button"
          className="btn-3d btn-warning btn-3d-sm"
          onClick={handlePlay}
          disabled={!text?.trim()}
        >
          <Play size={13} />
          {paused ? '继续' : label}
        </button>

        {speaking && !paused && (
          <button
            type="button"
            className="btn-3d btn-ghost btn-3d-sm"
            onClick={handlePause}
          >
            <Pause size={13} />
            暂停
          </button>
        )}

        {(speaking || paused) && (
          <button
            type="button"
            className="btn-3d btn-ghost btn-3d-sm"
            onClick={handleStop}
          >
            <Square size={12} />
            停止
          </button>
        )}

        {onRateChange && (
          <div style={{ display: 'inline-flex', gap: 4, marginLeft: 4 }}>
            {[0.7, 1.0].map((preset) => {
              const active = Math.abs(rate - preset) < 0.05;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onRateChange(preset)}
                  className="seg-btn"
                  style={{
                    padding: '4px 9px',
                    fontSize: 12,
                    borderRadius: 9,
                    background: active ? '#C66E08' : '#FFFFFF',
                    borderColor: active ? '#C66E08' : '#E7DECB',
                    color: active ? '#FFFFFF' : '#6E6355',
                    boxShadow: 'none',
                  }}
                >
                  {preset === 0.7 ? '0.7x 慢速' : '1.0x 正常'}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {notice && (
        <span style={{ fontSize: 12, color: '#B53225', fontWeight: 600 }}>{notice}</span>
      )}
    </div>
  );
}
