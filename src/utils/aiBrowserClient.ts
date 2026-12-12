import type { AiDiagnosisResult } from '../types/lab';

/**
 * 浏览器直连调用（Browser Direct Call）
 * ----------------------------------------
 * API-Key 仅保存在当前浏览器会话的 sessionStorage 中，
 * 由浏览器直接向所选模型官方接口发起 HTTPS 请求，
 * 不经过、也不存储于任何第三方服务器。
 */

export type ModelChoice = 'gemini-flash' | 'deepseek-pro';

export interface AiModelMeta {
  id: ModelChoice;
  /** 卡片主标题（与设计稿一致） */
  label: string;
  /** 卡片展示的模型 ID（与设计稿一致） */
  displayModelId: string;
  /** 卡片展示的接口域名/路径（与设计稿一致） */
  endpoint: string;
  /** 实际发起请求时使用的模型名（确保官方接口可用） */
  requestModel: string;
  /** API-Key 输入框占位提示 */
  keyPlaceholder: string;
  /** 官方接口完整基址 */
  baseUrl: string;
}

/**
 * 模型清单：展示文案严格对齐设计稿；
 * requestModel 采用各厂商当前可用的模型名，保证直连请求可被官方接口接受。
 */
export const AI_MODELS: AiModelMeta[] = [
  {
    id: 'gemini-flash',
    label: 'Gemini 3 Flash',
    displayModelId: 'gemini-3-flash-preview',
    endpoint: 'generativelanguage.googleapis.com/v1beta',
    requestModel: 'gemini-2.5-flash',
    keyPlaceholder: '输入 Gemini API-Key',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'deepseek-pro',
    label: 'DeepSeek-V4-Pro',
    displayModelId: 'deepseek-v4-pro',
    endpoint: 'api.deepseek.com/chat/completions',
    requestModel: 'deepseek-chat',
    keyPlaceholder: '输入 DeepSeek API-Key (sk-...)',
    baseUrl: 'https://api.deepseek.com',
  },
];

const STORAGE_KEYS = 'scf_ai_keys';
const STORAGE_MODEL = 'scf_ai_confirmed_model';

export function getModelMeta(id: ModelChoice): AiModelMeta {
  return AI_MODELS.find((m) => m.id === id) ?? AI_MODELS[0];
}

function safeRead(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function safeWrite(map: Record<string, string>): void {
  try {
    sessionStorage.setItem(STORAGE_KEYS, JSON.stringify(map));
  } catch {
    // sessionStorage 不可用时静默忽略
  }
}

export function loadStoredKeys(): Record<string, string> {
  return safeRead();
}

export function saveStoredKey(modelId: ModelChoice, key: string): void {
  const map = safeRead();
  if (key.trim()) {
    map[modelId] = key.trim();
  } else {
    delete map[modelId];
  }
  safeWrite(map);
}

export function getStoredKey(modelId: ModelChoice): string {
  return safeRead()[modelId] ?? '';
}

export function hasApiKey(modelId: ModelChoice): boolean {
  return Boolean(getStoredKey(modelId));
}

export function loadConfirmedModel(): ModelChoice {
  try {
    const raw = sessionStorage.getItem(STORAGE_MODEL);
    if (raw === 'gemini-flash' || raw === 'deepseek-pro') return raw;
  } catch {
    // ignore
  }
  return 'deepseek-pro';
}

export function saveConfirmedModel(modelId: ModelChoice): void {
  try {
    sessionStorage.setItem(STORAGE_MODEL, modelId);
  } catch {
    // ignore
  }
}

function safeParseModelJson(raw: string): any {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function friendlyError(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    const msg = err.message;
    if (/Failed to fetch|NetworkError|CORS|跨域/i.test(msg)) {
      return `${fallback}：浏览器直连请求被拦截（可能是 CORS 跨域限制或网络不通），请检查网络或稍后重试。`;
    }
    return msg;
  }
  return fallback;
}

const DIAGNOSE_SYSTEM = `你是供应链金融风控专家。输出必须全部使用简体中文，严格返回如下 JSON 结构：
{"riskLevel":"低风险|中等风险|较高风险|高风险","executiveSummary":"...","anomalies":[{"title":"...","metric":"...","severity":"正常|关注|预警","explanation":"..."}],"transmissionAnalysis":"...","optimizationActions":[{"action":"...","expectedImpact":"...","priority":"高|中|低"}],"focusReply":"..."}`;

const CHAT_SYSTEM_PREFIX = `你是供应链金融实验室的专业风控与金融建模顾问。请结合用户当前实验参数与量化结果，用简练清晰的简体中文回答问题（180字以内，直接给出定量分析与可执行建议）。`;

export interface DiagnoseArgs {
  model: ModelChoice;
  apiKey: string;
  labSnapshot: unknown;
  pythonResult: unknown;
  focusPrompt: string;
}

export async function diagnoseWithBrowserDirect(
  args: DiagnoseArgs
): Promise<AiDiagnosisResult> {
  const meta = getModelMeta(args.model);
  if (!args.apiKey.trim()) {
    throw new Error('未配置 API-Key，请先在「大模型设置」中输入并确认。');
  }

  const promptText = `你是一位资深供应链金融风控总监与量化建模专家。请严格依据以下实验室实时业务参数、信用评估与Python量化求解指标，用简练专业的简体中文输出风险诊断与融资结构优化建议。

【当前实验场景与业务参数】
${JSON.stringify(args.labSnapshot, null, 2)}

【Python 量化求解结果】
${JSON.stringify(args.pythonResult ?? {}, null, 2)}

【本次诊断重点要求】
${args.focusPrompt || '全面识别三流错配、质押跌价、账期错配或核心企业传导隐患，给出量化缓释措施。'}`;

  try {
    if (args.model === 'deepseek-pro') {
      const resp = await fetch(`${meta.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${args.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: meta.requestModel,
          messages: [
            { role: 'system', content: DIAGNOSE_SYSTEM },
            { role: 'user', content: promptText },
          ],
          response_format: { type: 'json_object' },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error?.message || 'DeepSeek 接口调用失败');
      }
      return safeParseModelJson(data?.choices?.[0]?.message?.content ?? '{}');
    }

    // Gemini 3 Flash 浏览器直连
    const resp = await fetch(
      `${meta.baseUrl}/models/${meta.requestModel}:generateContent?key=${encodeURIComponent(
        args.apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: DIAGNOSE_SYSTEM }] },
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data?.error?.message || 'Gemini 接口调用失败');
    }
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    return safeParseModelJson(text);
  } catch (err) {
    throw new Error(friendlyError(err, 'AI 风险诊断请求失败'));
  }
}

export interface ChatArgs {
  model: ModelChoice;
  apiKey: string;
  question: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  labSnapshot: unknown;
  pythonResult: unknown;
}

export async function chatWithBrowserDirect(
  args: ChatArgs
): Promise<{ reply: string; modelLabel: string }> {
  const meta = getModelMeta(args.model);
  if (!args.apiKey.trim()) {
    throw new Error('未配置 API-Key，请先在「大模型设置」中输入并确认。');
  }

  const systemInstruction = `${CHAT_SYSTEM_PREFIX}

【当前实验快照】
${JSON.stringify(args.labSnapshot ?? {}, null, 2)}

【Python 量化指标】
${JSON.stringify(args.pythonResult ?? {}, null, 2)}`;

  const safeHistory = Array.isArray(args.history)
    ? args.history
        .slice(-6)
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string'
        )
    : [];

  try {
    if (args.model === 'deepseek-pro') {
      const resp = await fetch(`${meta.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${args.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: meta.requestModel,
          messages: [
            { role: 'system', content: systemInstruction },
            ...safeHistory,
            { role: 'user', content: args.question.trim() },
          ],
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error?.message || 'DeepSeek 问答调用失败');
      }
      return {
        reply: data?.choices?.[0]?.message?.content ?? '未收到有效回复',
        modelLabel: meta.label,
      };
    }

    // Gemini 浏览器直连
    const transcript = safeHistory
      .map((m) => `${m.role === 'user' ? '用户' : '顾问'}：${m.content}`)
      .join('\n');
    const promptWithHistory = transcript
      ? `历史对话：\n${transcript}\n\n当前提问：${args.question.trim()}`
      : args.question.trim();

    const resp = await fetch(
      `${meta.baseUrl}/models/${meta.requestModel}:generateContent?key=${encodeURIComponent(
        args.apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: promptWithHistory }] }],
        }),
      }
    );
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data?.error?.message || 'Gemini 问答调用失败');
    }
    return {
      reply: (data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '暂无返回内容').trim(),
      modelLabel: meta.label,
    };
  } catch (err) {
    throw new Error(friendlyError(err, '大模型问答请求失败'));
  }
}
