import type { Question, Subject } from '../core/types';

export type AIMode = 'local' | 'remote';

export interface AIConfig {
  endpoint: string | null;
  mode: AIMode;
}

export interface AIExplainRequest {
  subject: Subject;
  question: Question;
  userAnswer?: string;
  grade?: number;
}

export interface AIExplainResponse {
  mode: AIMode;
  title: string;
  reply: string;
  tips: string[];
  notice?: string;
}

export interface AIFollowUpRequest {
  subject: Subject;
  question: Question;
  userQuestion: string;
  userAnswer?: string;
}

export interface AISimilarRequest {
  subject: Subject;
  question: Question;
}

const LOCAL_MODE_NOTICE =
  '当前运行在本地启发式助教模式（未配置后端 AI 代理地址 VITE_AI_API_ENDPOINT）。';

const SUBJECT_LABELS: Record<Subject, string> = {
  chinese: '语文',
  math: '数学',
  english: '英语',
  science: '科学',
};

/**
 * 从构建环境变量安全读取后端 AI 代理地址（绝不在前端硬编码 API Key）。
 */
export function getAIConfig(): AIConfig {
  let endpoint: string | undefined;
  try {
    const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
    endpoint = metaEnv?.VITE_AI_API_ENDPOINT?.trim();
  } catch {
    endpoint = undefined;
  }

  if (endpoint) {
    return { endpoint, mode: 'remote' };
  }
  return { endpoint: null, mode: 'local' };
}

export function isRemoteAIConfigured(): boolean {
  return getAIConfig().mode === 'remote';
}

async function postToProxy<T>(
  endpoint: string,
  body: Record<string, unknown>,
  timeoutMs: number = 12000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`AI 代理响应异常（HTTP ${response.status}）`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 错题分步讲解：配置了代理端点则请求后端，否则返回内置启发式讲解。
 */
export async function explainQuestion(
  req: AIExplainRequest,
): Promise<AIExplainResponse> {
  const config = getAIConfig();
  if (config.endpoint) {
    try {
      const data = await postToProxy<{ reply: string; tips?: string[]; title?: string }>(
        config.endpoint,
        { action: 'explain', ...req },
      );
      return {
        mode: 'remote',
        title: data.title ?? 'AI 助教讲解',
        reply: data.reply,
        tips: data.tips ?? [],
      };
    } catch {
      // 远端失败时自动降级到本地讲解
    }
  }

  const subjectLabel = SUBJECT_LABELS[req.subject];
  const userPart = req.userAnswer
    ? `你刚刚填/选了「${req.userAnswer}」，没关系，我们一起来拆解：`
    : '我们一步一步来看这道题：';

  const tips: string[] = [];
  if (req.subject === 'math') {
    tips.push('先圈出题目里的数字、单位和关键词（如“一共”“剩下”“每份”）。');
    tips.push('列式后用逆运算再验算一遍。');
  } else if (req.subject === 'english') {
    tips.push('点击朗读听一听关键词，留意发音和拼写对应关系。');
    tips.push('把正确答案放回句子里通读一遍，看语境是否通顺。');
  } else if (req.subject === 'chinese') {
    tips.push('先读懂句子意思，再结合上下文或词义排除明显不合适的选项。');
    tips.push('好词好句可以大声读两遍加深印象。');
  } else {
    tips.push('回忆生活里的观察现象，思考“为什么会这样”。');
    tips.push('把实验条件和现象一一对应，避免混淆概念。');
  }

  return {
    mode: 'local',
    title: `${subjectLabel}小助教 · 启发讲解`,
    reply: `${userPart}\n\n正确答案是「${req.question.answer}」。\n解析：${req.question.explanation}`,
    tips,
    notice: LOCAL_MODE_NOTICE,
  };
}

/**
 * 错题追问：支持孩子针对不懂的地方继续提问。
 */
export async function followUpQuestion(
  req: AIFollowUpRequest,
): Promise<AIExplainResponse> {
  const config = getAIConfig();
  if (config.endpoint) {
    try {
      const data = await postToProxy<{ reply: string; tips?: string[]; title?: string }>(
        config.endpoint,
        { action: 'follow_up', ...req },
      );
      return {
        mode: 'remote',
        title: data.title ?? 'AI 助教回答',
        reply: data.reply,
        tips: data.tips ?? [],
      };
    } catch {
      // 降级本地模式
    }
  }

  const ask = req.userQuestion.trim();
  let reply = `关于你问的「${ask || '这道题'}」：\n先看题目关键信息：「${req.question.prompt}」。\n核心思路是：${req.question.explanation}`;

  if (ask.includes('为什么') || ask.includes('原因')) {
    reply = `为什么答案是「${req.question.answer}」呢？\n核心原因：${req.question.explanation}\n试着用自己的话把这句话复述一遍，就会记得更牢！`;
  } else if (ask.includes('提示') || ask.includes('不会')) {
    reply = `给你一个小提示：\n先别急着看答案，把题目慢慢读一遍，重点注意「${SUBJECT_LABELS[req.subject]}」里刚学过的知识点。\n再核对一下解析思路：${req.question.explanation}`;
  } else if (ask.includes('例子') || ask.includes('举例')) {
    reply = `我们可以结合生活来举例：\n回想一下刚才微课里学到的知识点，把题目里的词或数字换成身边的东西（如苹果、书本、天气变化）再试一次。\n记住答案「${req.question.answer}」背后的规律：${req.question.explanation}`;
  }

  return {
    mode: 'local',
    title: '小助教 · 追问解答',
    reply,
    tips: ['还可以点“举一反三”换个角度巩固一下。'],
    notice: LOCAL_MODE_NOTICE,
  };
}

/**
 * 举一反三：为当前题目生成同类练习思路（或远端 AI 变式题）。
 */
export async function generateSimilarPractice(
  req: AISimilarRequest,
): Promise<AIExplainResponse> {
  const config = getAIConfig();
  if (config.endpoint) {
    try {
      const data = await postToProxy<{ reply: string; tips?: string[]; title?: string }>(
        config.endpoint,
        { action: 'similar', ...req },
      );
      return {
        mode: 'remote',
        title: data.title ?? '举一反三变式题',
        reply: data.reply,
        tips: data.tips ?? [],
      };
    } catch {
      // 降级本地模式
    }
  }

  const strategies: Record<Subject, string> = {
    math: '把题目中的数字换成相近的数，先自己估一估结果，再动笔算一遍，最后用反算检查！',
    chinese: '尝试用「正确答案」或其中的关键词自己造一个完整通顺的句子，再读给家长听。',
    english: '把句子里的核心单词替换成另一个学过的词，大声朗读 2 遍，练习句型迁移。',
    science: '想一想在家里或校园里，还能观察到哪一个类似的科学现象？尝试说给爸爸妈妈听。',
  };

  return {
    mode: 'local',
    title: '举一反三 · 巩固任务',
    reply: `针对原题「${req.question.prompt}」：\n${strategies[req.subject]}\n\n巩固要点：${req.question.explanation}`,
    tips: ['如需 AI 实时生成新题目，可在部署环境配置 VITE_AI_API_ENDPOINT 指向后端代理。'],
    notice: LOCAL_MODE_NOTICE,
  };
}
