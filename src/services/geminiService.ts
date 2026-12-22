import type { HealthReportParameter, MahaUserData, PendingAIAction } from '../types/maha';
import { getProfileDisplayName } from '../utils/notificationEngine';

export const GEMINI_PRIMARY_MODEL = 'gemini-3.8-flash';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export const MISSING_KEY_ERROR =
  'Please connect your personal Gemini API key in Settings → AI Companion to use MAHA AI.';

export const CONNECTION_ERROR_MESSAGE =
  'Could not connect to Gemini right now. Please double-check your API key in Settings → AI Companion and try again.';

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
  functionCall?: { name: string; args?: Record<string, unknown> };
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

interface GeminiModelListItem {
  name?: string;
  supportedGenerationMethods?: string[];
}

interface GeminiModelListResponse {
  models?: GeminiModelListItem[];
}

const MAHA_FUNCTION_DECLARATIONS = [
  {
    name: 'add_shopping_item',
    description: 'Add a grocery or household item to the user shopping list.',
    parameters: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING', description: 'Item name, e.g. Milk, Tomatoes, Curd' },
        quantity: { type: 'STRING', description: 'Quantity, e.g. 1 litre, 500g, 1 pack' },
        category: {
          type: 'STRING',
          description:
            'One of: Vegetables, Fruits, Groceries, Dairy, Household, Personal care, Medicines, Other',
        },
        estimatedPrice: { type: 'NUMBER', description: 'Estimated price in INR' },
      },
      required: ['name'],
    },
  },
  {
    name: 'create_task',
    description: 'Create a daily or upcoming task for the user.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Task title' },
        category: {
          type: 'STRING',
          description: 'One of: Household, Personal, Health, Shopping, Family, Devotional, Other',
        },
        dueDate: { type: 'STRING', description: 'YYYY-MM-DD date' },
        reminderTime: { type: 'STRING', description: 'HH:mm 24-hour time' },
        priority: { type: 'STRING', description: 'low, medium, or high' },
      },
      required: ['title'],
    },
  },
  {
    name: 'add_calendar_event',
    description: 'Add a calendar event such as a birthday, pooja, festival, or family gathering.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Event title' },
        date: { type: 'STRING', description: 'YYYY-MM-DD date' },
        time: { type: 'STRING', description: 'HH:mm time' },
        category: {
          type: 'STRING',
          description:
            'One of: Birthday, Anniversary, Festival, Pooja, Ceremony, Family Gathering, Doctor Appointment, Personal',
        },
        notes: { type: 'STRING', description: 'Optional event notes' },
      },
      required: ['title', 'date'],
    },
  },
  {
    name: 'log_food',
    description: 'Log a meal or snack with approximate nutrition values.',
    parameters: {
      type: 'OBJECT',
      properties: {
        foodName: { type: 'STRING', description: 'Meal name' },
        mealType: {
          type: 'STRING',
          description: 'breakfast, mid-morning, lunch, evening-snack, or dinner',
        },
        quantity: { type: 'STRING', description: 'Portion size' },
        calories: { type: 'NUMBER', description: 'Approximate kcal' },
        protein: { type: 'NUMBER', description: 'Approximate protein grams' },
      },
      required: ['foodName'],
    },
  },
  {
    name: 'add_sankalp',
    description: 'Add a devotional Sankalp / Vow to Devotional Space.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Sankalp title' },
        intention: { type: 'STRING', description: 'Prayer or intention' },
        preferredTemple: { type: 'STRING', description: 'Temple name' },
        plannedDate: { type: 'STRING', description: 'YYYY-MM-DD planned date' },
      },
      required: ['title'],
    },
  },
  {
    name: 'add_diary_entry',
    description: 'Save a private diary memory or reflection.',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Entry title' },
        content: { type: 'STRING', description: 'Entry text' },
        mood: { type: 'STRING', description: 'peaceful, grateful, joyful, reflective, or tired' },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'add_medicine',
    description: 'Add a medicine to the user medicine schedule.',
    parameters: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING', description: 'Medicine name' },
        dosage: { type: 'STRING', description: 'Dosage e.g. 1 tablet' },
        instructions: { type: 'STRING', description: 'e.g. After lunch' },
        totalQuantity: { type: 'NUMBER', description: 'Total tablets in pack' },
      },
      required: ['name'],
    },
  },
];

function summarizeAction(name: string, args: Record<string, unknown>): string {
  switch (name) {
    case 'add_shopping_item':
      return `Add "${args.name}" (${args.quantity || '1 unit'}) to Shopping (${args.category || 'Groceries'})`;
    case 'create_task':
      return `Create task: "${args.title}" (${args.category || 'Personal'}, due ${args.dueDate || 'today'})`;
    case 'add_calendar_event':
      return `Add calendar event: "${args.title}" on ${args.date}${args.time ? ` at ${args.time}` : ''}`;
    case 'log_food':
      return `Log meal: "${args.foodName}" (${args.mealType || 'lunch'}, ~${args.calories || 250} kcal)`;
    case 'add_sankalp':
      return `Add Sankalp: "${args.title}"${args.preferredTemple ? ` (${args.preferredTemple})` : ''}`;
    case 'add_diary_entry':
      return `Save Diary note: "${args.title}"`;
    case 'add_medicine':
      return `Add medicine: "${args.name}" (${args.dosage || '1 dose'})`;
    default:
      return `${name}(${JSON.stringify(args)})`;
  }
}

function normalizeGeminiApiError(status: number, message?: string): string {
  const raw = (message || '').toLowerCase();
  if (
    status === 400 &&
    (raw.includes('api key not valid') || raw.includes('api_key_invalid'))
  ) {
    return 'Your Gemini API key appears invalid. Please check it in Settings → AI Companion.';
  }
  if (status === 401 || status === 403 || raw.includes('permission_denied')) {
    return 'Gemini API key was rejected (403). Please verify your key in Google AI Studio and update it in Settings → AI Companion.';
  }
  if (status === 429 || raw.includes('quota') || raw.includes('resource_exhausted')) {
    return 'Your Gemini API key reached its temporary rate limit. Please wait a minute and try again.';
  }
  if (status === 503 || raw.includes('high demand') || raw.includes('overloaded')) {
    return 'Gemini is experiencing high demand right now. We retried and checked fallback Flash models — please try again in a moment.';
  }
  return message?.trim() || CONNECTION_ERROR_MESSAGE;
}

/**
 * Normalizes a model identifier so `models/` is never doubled in the REST URL.
 */
export function normalizeGeminiModelId(modelId: string): string {
  return modelId.trim().replace(/^models\//i, '').trim();
}

export function buildGeminiGenerateUrl(modelId: string, apiKey: string): string {
  const cleanId = normalizeGeminiModelId(modelId) || GEMINI_PRIMARY_MODEL;
  return `${GEMINI_BASE_URL}/${encodeURIComponent(cleanId)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
}

/**
 * Pure predicate deciding whether a failed Gemini response should trigger
 * a 1.5s retry on the primary model followed by dynamic Flash fallback.
 */
export function shouldRetryOrFallbackGemini(status: number, message?: string): boolean {
  if (status === 503 || status === 429 || status === 404) {
    return true;
  }
  const lower = (message || '').toLowerCase();
  return (
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('not available') ||
    lower.includes('no longer available') ||
    lower.includes('not found') ||
    lower.includes('is not supported')
  );
}

/**
 * Pure selector for dynamic fallback: filters Google's `/v1beta/models` list for
 * models supporting `generateContent` whose name contains `"flash"`,
 * excluding the failed primary model and retired `gemini-2.0-flash`.
 */
export function selectFallbackFlashModel(
  models: GeminiModelListItem[],
  excludeModel = GEMINI_PRIMARY_MODEL
): string | null {
  const excluded = new Set<string>([
    normalizeGeminiModelId(excludeModel).toLowerCase(),
    'gemini-3.8-flash',
    'gemini-2.0-flash',
  ]);
  const candidates = (models || [])
    .filter(
      (m) =>
        typeof m?.name === 'string' &&
        m.name.toLowerCase().includes('flash') &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
    )
    .map((m) => normalizeGeminiModelId(m.name!))
    .filter((id) => Boolean(id) && !excluded.has(id.toLowerCase()));

  return candidates[0] ?? null;
}

async function discoverAvailableFlashModel(
  trimmedKey: string,
  excludeModel = GEMINI_PRIMARY_MODEL
): Promise<string | null> {
  try {
    const listUrl = `${GEMINI_BASE_URL}?key=${encodeURIComponent(trimmedKey)}`;
    const res = await fetch(listUrl, { method: 'GET' });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => ({}))) as GeminiModelListResponse;
    return selectFallbackFlashModel(json.models ?? [], excludeModel);
  } catch {
    return null;
  }
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiDirect(
  apiKey: string,
  payload: Record<string, unknown>
): Promise<{ data: GeminiGenerateResponse; modelUsed: string }> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(MISSING_KEY_ERROR);
  }

  const invokeModel = async (modelId: string) => {
    const cleanModel = normalizeGeminiModelId(modelId);
    const endpoint = buildGeminiGenerateUrl(cleanModel, trimmedKey);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => ({}))) as GeminiGenerateResponse;
    return { res, json, model: cleanModel };
  };

  // 1. Try primary model (gemini-3.8-flash)
  let attempt = await invokeModel(GEMINI_PRIMARY_MODEL);

  if (
    !attempt.res.ok &&
    shouldRetryOrFallbackGemini(attempt.res.status, attempt.json?.error?.message)
  ) {
    // 2. Wait 1.5s and retry gemini-3.8-flash once
    await waitMs(1500);
    attempt = await invokeModel(GEMINI_PRIMARY_MODEL);

    // 3. If it still fails, dynamically discover an available Flash model (excluding 3.8 & retired 2.0)
    if (!attempt.res.ok) {
      const fallbackModel = await discoverAvailableFlashModel(trimmedKey, GEMINI_PRIMARY_MODEL);
      if (fallbackModel) {
        attempt = await invokeModel(fallbackModel);
      }
    }
  }

  if (!attempt.res.ok) {
    throw new Error(normalizeGeminiApiError(attempt.res.status, attempt.json?.error?.message));
  }

  return { data: attempt.json, modelUsed: attempt.model };
}

function extractTextAndActions(data: GeminiGenerateResponse): {
  text: string;
  proposedActions: PendingAIAction[];
} {
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const textSegments: string[] = [];
  const proposedActions: PendingAIAction[] = [];

  for (const part of parts) {
    if (typeof part.text === 'string' && part.text.trim()) {
      textSegments.push(part.text.trim());
    }
    if (part.functionCall?.name) {
      const args = (part.functionCall.args ?? {}) as Record<string, unknown>;
      proposedActions.push({
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: part.functionCall.name,
        summary: summarizeAction(part.functionCall.name, args),
        args,
        status: 'pending',
      });
    }
  }

  return {
    text: textSegments.join('\n\n'),
    proposedActions,
  };
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(unfenced) as Record<string, unknown>;
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('Could not parse structured AI response. Please try again.');
  }
}

function buildCompactContext(userData: MahaUserData): string {
  const { profile, medicines, appointments, tasks, sankalps } = userData;
  const displayName = getProfileDisplayName(profile);
  const activeMeds = medicines
    .filter((m) => m.status === 'active')
    .map((m) => `${m.name} (${m.dosage}, ${m.remainingQuantity} left)`)
    .join('; ');
  const pendingTasks = tasks
    .filter((t) => !t.completed)
    .slice(0, 5)
    .map((t) => `${t.title} [${t.dueDate}]`)
    .join('; ');
  const nextAppts = appointments
    .filter((a) => a.status === 'upcoming')
    .slice(0, 3)
    .map((a) => `${a.doctorName} (${a.speciality}) on ${a.date} ${a.time}`)
    .join('; ');

  const lines = [
    `User Preferred Name: ${displayName} (Full Name: ${profile.name || displayName}, DOB: ${profile.dateOfBirth}, Diet: ${profile.dietaryPreference}).`,
    `Pending tasks: ${pendingTasks || 'None'}.`,
    `Active Sankalps: ${sankalps.filter((s) => s.status === 'pending').map((s) => s.title).join('; ') || 'None'}.`,
    `Today's date: ${new Date().toISOString().slice(0, 10)}.`,
  ];

  if (profile.preferences.shareHealthWithAI) {
    lines.push(
      `Health conditions: ${profile.healthConditions.join(', ') || 'None listed'}. Allergies: ${profile.allergies.join(', ') || 'None'}.`,
      `Active medicines: ${activeMeds || 'None'}.`,
      `Upcoming doctor visits: ${nextAppts || 'None'}.`
    );
  }

  return lines.join('\n');
}

export async function testGeminiConnection(apiKey: string): Promise<
  { ok: true; message: string; modelUsed: string } | { ok: false; error: string }
> {
  if (!apiKey.trim()) {
    return { ok: false, error: MISSING_KEY_ERROR };
  }
  try {
    const { data, modelUsed } = await callGeminiDirect(apiKey, {
      contents: [
        {
          role: 'user',
          parts: [{ text: 'Reply with only the single word: Namaskaram' }],
        },
      ],
    });
    const { text } = extractTextAndActions(data);
    return {
      ok: true,
      modelUsed,
      message: `Connected cleanly via ${modelUsed}! Response: "${text || 'Namaskaram'}"`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : CONNECTION_ERROR_MESSAGE,
    };
  }
}

export async function sendMahaAssistantMessage(params: {
  apiKey: string;
  userPrompt: string;
  userData: MahaUserData;
  attachment?: { base64: string; mimeType: string; fileName: string };
}): Promise<{ text: string; proposedActions: PendingAIAction[] }> {
  return sendMahaAIChat({
    apiKey: params.apiKey,
    userText: params.userPrompt,
    userData: params.userData,
    attachment: params.attachment
      ? {
          base64: params.attachment.base64,
          mimeType: params.attachment.mimeType,
          name: params.attachment.fileName,
        }
      : undefined,
  });
}

export async function sendMahaAIChat(params: {
  apiKey: string;
  userText: string;
  userData: MahaUserData;
  attachment?: { base64: string; mimeType: string; name: string };
}): Promise<{ text: string; proposedActions: PendingAIAction[] }> {
  const parts: GeminiPart[] = [];
  if (params.attachment?.base64 && params.attachment?.mimeType) {
    parts.push({
      inlineData: {
        mimeType:
          params.attachment.mimeType === 'image/jpg'
            ? 'image/jpeg'
            : params.attachment.mimeType,
        data: params.attachment.base64,
      },
    });
  }
  parts.push({
    text: params.userText.trim() || 'Please review this attachment and help me summarize it clearly.',
  });

  const displayName = getProfileDisplayName(params.userData.profile);
  const systemInstruction = `You are MAHA — a warm, dignified, culturally attentive personal AI life companion for Indian mothers, parents, and families ("Making Every Day Easier, Healthier & Happier").
Always address the user warmly by their saved nickname/name: "${displayName}".
You fluently understand and respond naturally in English, Telugu (తెలుగు), Roman Telugu (Tenglish), and mixed Telugu-English, matching whichever language or script the user speaks or writes in.
STRICT MEDICAL & SAFETY RULES:
- Never diagnose diseases, prescribe medicines, or change prescribed dosages.
- For medical questions or lab reports, explain calmly in simple everyday language and encourage discussing with their doctor.
- Clearly label nutrition/calorie estimates as approximate.
- When the user asks to add groceries, tasks, calendar events, meals, medicines, diary notes, or sankalps, call the appropriate function tool so the app can ask for confirmation before saving.

USER CONTEXT:
${buildCompactContext(params.userData)}`;

  const { data } = await callGeminiDirect(params.apiKey, {
    system_instruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts }],
    tools: [{ functionDeclarations: MAHA_FUNCTION_DECLARATIONS }],
  });

  const extracted = extractTextAndActions(data);
  const fallbackText =
    extracted.proposedActions.length > 0
      ? `I prepared ${extracted.proposedActions.length} action${extracted.proposedActions.length > 1 ? 's' : ''} for your review below. Please tap Confirm to save directly into MAHA.`
      : 'I received your message, though no text response was returned. Please try rephrasing.';

  return {
    text: extracted.text || fallbackText,
    proposedActions: extracted.proposedActions,
  };
}

export async function analyzeMedicalReportWithAI(params: {
  apiKey: string;
  reportTitle: string;
  base64?: string;
  mimeType?: string;
  rawNotes?: string;
}): Promise<{
  summary: string;
  parameters: HealthReportParameter[];
  doctorQuestions: string[];
}> {
  const parts: GeminiPart[] = [];
  if (params.base64 && params.mimeType) {
    parts.push({
      inlineData: {
        mimeType: params.mimeType === 'image/jpg' ? 'image/jpeg' : params.mimeType,
        data: params.base64,
      },
    });
  }
  parts.push({
    text: `Extract visible lab parameters from this medical report ("${params.reportTitle}") and return strict JSON ONLY with shape:
{"summary":"...","parameters":[{"name":"...","value":"...","unit":"...","referenceRange":"...","status":"normal|borderline|out-of-range","simpleNote":"..."}],"doctorQuestions":["..."]}
STRICT SAFETY RULES:
- Extract ONLY values explicitly present. NEVER fabricate values or units.
- NEVER diagnose any medical condition or prescribe any medicine or supplement.
- Explain each test in calm, simple everyday language.
- Provide 2-4 thoughtful questions the user can ask their doctor.
${params.rawNotes ? `Additional notes:\n${params.rawNotes}` : ''}`,
  });

  const { data } = await callGeminiDirect(params.apiKey, {
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json' },
  });

  const { text } = extractTextAndActions(data);
  const parsed = extractJsonObject(text || '{}');
  return {
    summary:
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary
        : 'Report reviewed. Please discuss these results directly with your doctor.',
    parameters: Array.isArray(parsed.parameters) ? (parsed.parameters as HealthReportParameter[]) : [],
    doctorQuestions: Array.isArray(parsed.doctorQuestions)
      ? (parsed.doctorQuestions as string[])
      : [],
  };
}

export async function estimateFoodNutritionWithAI(params: {
  apiKey: string;
  description: string;
  quantity: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<{
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
}> {
  const parts: GeminiPart[] = [];
  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType:
          params.imageMimeType === 'image/jpg' ? 'image/jpeg' : params.imageMimeType,
        data: params.imageBase64,
      },
    });
  }
  parts.push({
    text: `Estimate approximate Indian home-cooking nutrition for: "${params.description || 'Indian homemade meal'}" (portion: "${params.quantity || '1 standard serving'}").
Return strict JSON ONLY with shape:
{"foodName":"...","calories":280,"protein":9,"carbs":40,"fat":8,"fibre":5}`,
  });

  const { data } = await callGeminiDirect(params.apiKey, {
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json' },
  });

  const { text } = extractTextAndActions(data);
  const parsed = extractJsonObject(text || '{}');
  return {
    foodName:
      typeof parsed.foodName === 'string' && parsed.foodName.trim()
        ? parsed.foodName
        : params.description || 'Indian homemade meal',
    calories: Math.round(Number(parsed.calories) || 280),
    protein: Math.round(Number(parsed.protein) || 9),
    carbs: Math.round(Number(parsed.carbs) || 40),
    fat: Math.round(Number(parsed.fat) || 8),
    fibre: Math.round(Number(parsed.fibre) || 5),
  };
}
