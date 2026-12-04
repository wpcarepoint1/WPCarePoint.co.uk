import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const CHAT_MODEL = 'gemini-4-hydrogen';
const EMBEDDING_MODEL = 'gemini-embedding-2';

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

export function hasGeminiApiKey(): boolean {
  const raw = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(raw && raw !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /500|502|503|504|UNAVAILABLE|DEADLINE_EXCEEDED|ECONNRESET|ETIMEDOUT/i.test(
    msg
  );
}

async function withBackoff<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries || !isRetryableError(err)) {
        throw err;
      }
      const delayMs = 350 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      attempt += 1;
    }
  }
  throw lastError;
}

export async function generateEmbeddings(
  texts: string[]
): Promise<Array<number[] | null>> {
  if (!texts.length) return [];
  if (!hasGeminiApiKey()) {
    return texts.map(() => null);
  }

  const ai = getGeminiClient();
  const results: Array<number[] | null> = [];
  const batchSize = 20;

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const response = await withBackoff(() =>
      ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: batch,
      })
    );
    const embeddings = response.embeddings || [];
    for (let j = 0; j < batch.length; j += 1) {
      const vec = embeddings[j]?.values;
      results.push(Array.isArray(vec) && vec.length > 0 ? vec : null);
    }
  }

  return results;
}

export interface StructuredCareBotModelOutput {
  answer: string;
  detectedLanguage: 'en';
  recommendedPaths: string[];
  followUpQuestions: string[];
  offerLeadCapture: boolean;
  offerHumanHandover: boolean;
}

export async function generateStructuredCareBotReply(params: {
  systemInstruction: string;
  promptContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
}): Promise<StructuredCareBotModelOutput> {
  const ai = getGeminiClient();

  const response = await withBackoff(() =>
    ai.models.generateContent({
      model: CHAT_MODEL,
      contents: params.promptContents,
      config: {
        systemInstruction: params.systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description:
                'Clear, helpful UK English visitor response grounded strictly in the provided wpcarepoint.co.uk public knowledge context. Keep response concise (2 to 5 sentences or short clear bullets).',
            },
            detectedLanguage: {
              type: Type.STRING,
              description: 'Always "en" for UK English (en-GB).',
            },
            recommendedPaths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Zero to three verified routePath values from the provided context (e.g. "/services/ecommerce-development/", "/contact/").',
            },
            followUpQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Two short helpful UK English follow-up questions.',
            },
            offerLeadCapture: {
              type: Type.BOOLEAN,
              description:
                'True when the visitor shows interest in a project, redesign, speed fix, Care Plan, quotation, or consultation.',
            },
            offerHumanHandover: {
              type: Type.BOOLEAN,
              description:
                'True when the question needs human engineering scoping, custom pricing, or cannot be confirmed from public pages.',
            },
          },
          required: [
            'answer',
            'detectedLanguage',
            'recommendedPaths',
            'followUpQuestions',
            'offerLeadCapture',
            'offerHumanHandover',
          ],
        },
      },
    })
  );

  const rawText = (response.text || '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as Partial<StructuredCareBotModelOutput>;
  return {
    answer:
      typeof parsed.answer === 'string' && parsed.answer.trim()
        ? parsed.answer.trim()
        : "I can help you explore WPCarePoint's UK WordPress, WooCommerce, Care Plans, speed optimisation, and automation services, or connect you directly with our team at contact@wpcarepoint.co.uk.",
    detectedLanguage: 'en',
    recommendedPaths: Array.isArray(parsed.recommendedPaths)
      ? parsed.recommendedPaths.filter((p): p is string => typeof p === 'string').slice(0, 3)
      : [],
    followUpQuestions: Array.isArray(parsed.followUpQuestions)
      ? parsed.followUpQuestions
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .slice(0, 3)
      : [],
    offerLeadCapture: Boolean(parsed.offerLeadCapture),
    offerHumanHandover: Boolean(parsed.offerHumanHandover),
  };
}
