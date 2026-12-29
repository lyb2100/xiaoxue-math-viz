export type TTSLang = 'zh-CN' | 'en-US' | 'en-GB';
export type TTSRatePreset = 'slow' | 'normal';

export interface SpeakOptions {
  lang?: TTSLang;
  /** 预设速率：slow=0.7，normal=1.0；也可直接传数值 rate */
  preset?: TTSRatePreset;
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason: string) => void;
}

export interface SpeakResult {
  ok: boolean;
  reason?: 'unsupported' | 'empty' | 'error';
  message?: string;
}

export interface TTSStatus {
  supported: boolean;
  speaking: boolean;
  paused: boolean;
  pending: boolean;
}

export const TTS_RATE_MAP: Record<TTSRatePreset, number> = {
  slow: 0.7,
  normal: 1.0,
};

function getSynthesis(): SpeechSynthesis | null {
  if (typeof globalThis === 'undefined') return null;
  const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  const UtteranceCtor = (globalThis as { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance })
    .SpeechSynthesisUtterance;
  if (!synth || !UtteranceCtor || typeof synth.speak !== 'function') {
    return null;
  }
  return synth;
}

/**
 * 检测当前环境是否支持浏览器原生 Web Speech API。
 */
export function isTTSSupported(): boolean {
  return getSynthesis() !== null;
}

/**
 * 获取当前可用语音列表（在不支持的环境中返回空数组）。
 */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  const synth = getSynthesis();
  if (!synth || typeof synth.getVoices !== 'function') return [];
  try {
    return synth.getVoices();
  } catch {
    return [];
  }
}

/**
 * 选择最匹配目标语言的语音。
 */
export function pickVoiceForLang(lang: TTSLang): SpeechSynthesisVoice | null {
  const voices = getAvailableVoices();
  if (voices.length === 0) return null;

  const target = lang.toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === target);
  if (exact) return exact;

  const prefix = target.split('-')[0];
  const sameFamily = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  return sameFamily ?? null;
}

/**
 * 朗读文本。不支持时友好降级并返回 { ok: false, reason: 'unsupported' }。
 */
export function speak(text: string, options: SpeakOptions = {}): SpeakResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, reason: 'empty', message: '没有可朗读的内容' };
  }

  const synth = getSynthesis();
  if (!synth) {
    const message = '当前浏览器不支持语音朗读，请直接使用文字跟读。';
    options.onError?.(message);
    return { ok: false, reason: 'unsupported', message };
  }

  const lang: TTSLang = options.lang ?? 'zh-CN';
  const rate =
    typeof options.rate === 'number' && Number.isFinite(options.rate)
      ? Math.max(0.5, Math.min(1.5, options.rate))
      : TTS_RATE_MAP[options.preset ?? 'normal'];

  try {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = options.pitch ?? 1.0;
    utterance.volume = options.volume ?? 1.0;

    const voice = pickVoiceForLang(lang);
    if (voice) {
      utterance.voice = voice;
    }

    if (options.onStart) utterance.onstart = options.onStart;
    if (options.onEnd) utterance.onend = options.onEnd;
    utterance.onerror = () => {
      options.onError?.('语音播放遇到小问题，可以再点一次试试。');
    };

    synth.speak(utterance);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : '语音播放失败';
    options.onError?.(message);
    return { ok: false, reason: 'error', message };
  }
}

/**
 * 暂停当前朗读。
 */
export function pauseTTS(): void {
  const synth = getSynthesis();
  if (!synth) return;
  try {
    if (synth.speaking && !synth.paused) {
      synth.pause();
    }
  } catch {
    // 忽略部分浏览器在状态切换时的异常
  }
}

/**
 * 继续当前朗读。
 */
export function resumeTTS(): void {
  const synth = getSynthesis();
  if (!synth) return;
  try {
    if (synth.paused) {
      synth.resume();
    }
  } catch {
    // 忽略状态切换异常
  }
}

/**
 * 停止并清空朗读队列。
 */
export function stopTTS(): void {
  const synth = getSynthesis();
  if (!synth) return;
  try {
    synth.cancel();
  } catch {
    // 忽略异常
  }
}

/**
 * 获取当前朗读状态。
 */
export function getTTSStatus(): TTSStatus {
  const synth = getSynthesis();
  if (!synth) {
    return { supported: false, speaking: false, paused: false, pending: false };
  }
  return {
    supported: true,
    speaking: Boolean(synth.speaking),
    paused: Boolean(synth.paused),
    pending: Boolean(synth.pending),
  };
}
