import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import sendCelebrationEmailHandler from './api/send-celebration-email.ts';
import sendPushHandler from './api/send-push.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = 'gemini-helium';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  ...ALLOWED_IMAGE_MIME_TYPES,
  'application/pdf',
]);
const MAX_BASE64_LENGTH = 14 * 1024 * 1024; // ~10.5 MB decoded

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'Gemini API key is not configured on the server. Please check Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeGeminiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; statusCode?: number; message?: string };
  const rawMessage = anyErr?.message || 'Unable to reach Gemini AI service.';
  const lower = rawMessage.toLowerCase();

  if (anyErr?.statusCode === 503 || lower.includes('not configured on the server')) {
    return {
      status: 503,
      message: 'MAHA AI service is not configured yet. Please check your API key in Settings > Secrets.',
    };
  }
  if (
    anyErr?.status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid')
  ) {
    return {
      status: 401,
      message: 'Unable to authenticate with Gemini AI. Please verify the API key in Settings > Secrets.',
    };
  }
  if (anyErr?.status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'MAHA AI has temporarily reached its usage limit. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'Could not complete the AI request right now. Please try again shortly.',
  };
}

const MAHA_TOOLS = [
  {
    type: 'function' as const,
    name: 'add_shopping_item',
    description: 'Add a grocery or household item to the user shopping list.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Item name, e.g. Milk, Tomatoes, Curd' },
        quantity: { type: 'string', description: 'Quantity, e.g. 1 litre, 500g, 1 pack' },
        category: {
          type: 'string',
          description:
            'One of: Vegetables, Fruits, Groceries, Dairy, Household, Personal care, Medicines, Other',
        },
        estimatedPrice: { type: 'number', description: 'Estimated price in INR' },
      },
      required: ['name'],
    },
  },
  {
    type: 'function' as const,
    name: 'create_task',
    description: 'Create a daily or upcoming task for the user.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Task title' },
        category: {
          type: 'string',
          description: 'One of: Household, Personal, Health, Shopping, Family, Devotional, Other',
        },
        dueDate: { type: 'string', description: 'YYYY-MM-DD date' },
        reminderTime: { type: 'string', description: 'HH:mm 24-hour time' },
        priority: { type: 'string', description: 'low, medium, or high' },
      },
      required: ['title'],
    },
  },
  {
    type: 'function' as const,
    name: 'add_calendar_event',
    description: 'Add a calendar event such as a birthday, pooja, festival, or family gathering.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Event title' },
        date: { type: 'string', description: 'YYYY-MM-DD date' },
        time: { type: 'string', description: 'HH:mm time' },
        category: {
          type: 'string',
          description:
            'One of: Birthday, Anniversary, Festival, Pooja, Ceremony, Family Gathering, Doctor Appointment, Personal',
        },
        notes: { type: 'string', description: 'Optional event notes' },
      },
      required: ['title', 'date'],
    },
  },
  {
    type: 'function' as const,
    name: 'log_food',
    description: 'Log a meal or snack with approximate nutrition values.',
    parameters: {
      type: 'object',
      properties: {
        foodName: { type: 'string', description: 'Meal name' },
        mealType: {
          type: 'string',
          description: 'breakfast, mid-morning, lunch, evening-snack, or dinner',
        },
        quantity: { type: 'string', description: 'Portion size' },
        calories: { type: 'number', description: 'Approximate kcal' },
        protein: { type: 'number', description: 'Approximate protein grams' },
      },
      required: ['foodName'],
    },
  },
  {
    type: 'function' as const,
    name: 'add_sankalp',
    description: 'Add a devotional Sankalp / Vow to Devotional Space.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Sankalp title' },
        deity: { type: 'string', description: 'Deity name' },
        temple: { type: 'string', description: 'Temple name' },
        plannedDate: { type: 'string', description: 'YYYY-MM-DD planned date' },
        notes: { type: 'string', description: 'Optional devotional notes' },
      },
      required: ['title'],
    },
  },
  {
    type: 'function' as const,
    name: 'add_diary_entry',
    description: 'Save a private diary memory or reflection.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Entry title' },
        content: { type: 'string', description: 'Entry text' },
        mood: { type: 'string', description: 'Peaceful, Grateful, Joyful, Reflective, or Tired' },
      },
      required: ['title', 'content'],
    },
  },
  {
    type: 'function' as const,
    name: 'add_medicine',
    description: 'Add a medicine to the user medicine schedule.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Medicine name' },
        dosage: { type: 'string', description: 'Dosage e.g. 1 tablet' },
        instructions: { type: 'string', description: 'e.g. After lunch' },
        slot: { type: 'string', description: 'morning, afternoon, or night' },
        time: { type: 'string', description: 'HH:mm time' },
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
      return `Add Sankalp: "${args.title}"${args.temple ? ` (${args.temple})` : ''}`;
    case 'add_diary_entry':
      return `Save Diary note: "${args.title}"`;
    case 'add_medicine':
      return `Add medicine: "${args.name}" (${args.dosage || '1 dose'}, ${args.slot || 'morning'})`;
    default:
      return `${name}(${JSON.stringify(args)})`;
  }
}

function buildAttachmentBlock(
  base64: string,
  mimeType: string
): { type: 'image' | 'document'; mime_type: string; data: string } {
  const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  if (normalizedMime === 'application/pdf') {
    return {
      type: 'document',
      mime_type: 'application/pdf',
      data: base64,
    };
  }
  return {
    type: 'image',
    mime_type: normalizedMime,
    data: base64,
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
    throw new Error('Model returned an invalid JSON payload.');
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.json({ limit: '15mb' }));

  // Lightweight status check
  app.get('/api/gemini/health', (_req: Request, res: Response) => {
    res.json({
      ok: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: GEMINI_MODEL,
    });
  });

  // Live connection verification using server-side GEMINI_API_KEY
  app.post('/api/gemini/test', async (_req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: 'Reply with only the single word: Namaskaram',
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });
      const text = interaction.output_text?.trim() || 'Namaskaram';
      res.json({
        ok: true,
        modelUsed: GEMINI_MODEL,
        message: `Connected successfully. Response: "${text}"`,
      });
    } catch (err) {
      const normalized = normalizeGeminiError(err);
      res.status(normalized.status).json({ ok: false, error: normalized.message });
    }
  });

  // Main MAHA AI Companion chat with function calling + optional image/PDF attachment
  app.post('/api/gemini/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        userText?: unknown;
        contextSummary?: unknown;
        attachment?: { base64?: unknown; mimeType?: unknown; name?: unknown } | null;
      };

      const userText = typeof body?.userText === 'string' ? body.userText.trim() : '';
      const contextSummary =
        typeof body?.contextSummary === 'string' ? body.contextSummary.slice(0, 6000) : '';
      const attachment = body?.attachment;

      if (!userText && !attachment) {
        res.status(400).json({ error: 'Please provide a message or attachment.' });
        return;
      }
      if (userText.length > 8000) {
        res.status(400).json({ error: 'Message is too long. Please shorten your prompt.' });
        return;
      }

      const inputBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
      > = [];

      if (attachment && typeof attachment === 'object') {
        const mimeType = typeof attachment.mimeType === 'string' ? attachment.mimeType.toLowerCase() : '';
        const base64 = typeof attachment.base64 === 'string' ? attachment.base64 : '';
        if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
          res.status(400).json({ error: 'Unsupported attachment format. Please upload an image or PDF.' });
          return;
        }
        if (!base64 || base64.length > MAX_BASE64_LENGTH) {
          res.status(400).json({ error: 'Attachment exceeds the 10 MB limit.' });
          return;
        }
        inputBlocks.push(buildAttachmentBlock(base64, mimeType));
      }

      inputBlocks.push({
        type: 'text',
        text: userText || 'Please review this attachment and help me summarize it clearly.',
      });

      const systemInstruction = `You are MAHA — a warm, dignified, culturally attentive personal AI life companion for Indian mothers, parents, and families ("Making Every Day Easier, Healthier & Happier").
You fluently understand and respond naturally in English, Telugu (తెలుగు), Roman Telugu (Tenglish), and mixed Telugu-English, matching whichever language or script the user speaks or writes in.
STRICT MEDICAL & SAFETY RULES:
- Never diagnose diseases, prescribe medicines, or change prescribed dosages.
- For medical questions or lab reports, explain calmly in simple everyday language and encourage discussing with their doctor.
- Clearly label nutrition/calorie estimates as approximate.
- When the user asks to add groceries, tasks, calendar events, meals, medicines, diary notes, or sankalps, call the appropriate tool function so the app can ask for confirmation before saving.

USER CONTEXT:
${contextSummary || 'No extra context provided.'}`;

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: inputBlocks,
        system_instruction: systemInstruction,
        tools: MAHA_TOOLS,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const steps = interaction.steps ?? [];
      const proposedActions: Array<{
        id: string;
        name: string;
        summary: string;
        args: Record<string, unknown>;
        status: 'pending';
      }> = [];

      for (const step of steps) {
        if (step.type === 'function_call' && step.name) {
          const args = (step.arguments ?? {}) as Record<string, unknown>;
          proposedActions.push({
            id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: step.name,
            summary: summarizeAction(step.name, args),
            args,
            status: 'pending',
          });
        }
      }

      const responseText = interaction.output_text?.trim() || '';
      const fallbackText =
        proposedActions.length > 0
          ? `I prepared ${proposedActions.length} action${proposedActions.length > 1 ? 's' : ''} for your review below. Please tap Confirm to save directly into MAHA.`
          : 'I received your message, though no text response was returned. Please try rephrasing.';

      res.json({
        text: responseText || fallbackText,
        proposedActions,
      });
    } catch (err) {
      const normalized = normalizeGeminiError(err);
      res.status(normalized.status).json({ error: normalized.message });
    }
  });

  // Medical Report Educational Summary (non-diagnostic, structured JSON)
  app.post('/api/gemini/analyze-report', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        reportTitle?: unknown;
        base64?: unknown;
        mimeType?: unknown;
        rawNotes?: unknown;
      };

      const reportTitle = typeof body?.reportTitle === 'string' ? body.reportTitle.trim() : '';
      const rawNotes = typeof body?.rawNotes === 'string' ? body.rawNotes.slice(0, 15000) : '';
      const base64 = typeof body?.base64 === 'string' ? body.base64 : '';
      const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.toLowerCase() : '';

      if (!reportTitle || reportTitle.length > 300) {
        res.status(400).json({ error: 'Please provide a valid report title.' });
        return;
      }

      const inputBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
      > = [];

      if (base64 && mimeType) {
        if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
          res.status(400).json({ error: 'Unsupported report file type. Upload an image or PDF.' });
          return;
        }
        if (base64.length > MAX_BASE64_LENGTH) {
          res.status(400).json({ error: 'Report file exceeds the 10 MB limit.' });
          return;
        }
        inputBlocks.push(buildAttachmentBlock(base64, mimeType));
      }

      const prompt = `Extract visible lab parameters from this medical report ("${reportTitle}") and return strict JSON.
STRICT SAFETY RULES:
- Extract ONLY values explicitly present. NEVER fabricate values or units.
- NEVER diagnose any medical condition or prescribe any medicine or supplement.
- Explain each test in calm, simple everyday language.
- Provide 2-4 thoughtful questions the user can ask their doctor.
${rawNotes ? `Additional report text provided by user:\n${rawNotes}` : ''}`;

      inputBlocks.push({ type: 'text', text: prompt });

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: inputBlocks,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string', description: 'Calm plain-language educational overview.' },
              parameters: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    value: { type: 'string' },
                    unit: { type: 'string' },
                    referenceRange: { type: 'string' },
                    status: {
                      type: 'string',
                      description: 'normal, borderline, or out-of-range',
                    },
                    simpleNote: { type: 'string' },
                  },
                  required: ['name', 'value', 'unit', 'referenceRange', 'status', 'simpleNote'],
                },
              },
              doctorQuestions: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['summary', 'parameters', 'doctorQuestions'],
          },
        },
      });

      const parsed = extractJsonObject(interaction.output_text || '{}');
      res.json({
        summary:
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary
            : 'Report reviewed. Please discuss these results directly with your doctor.',
        parameters: Array.isArray(parsed.parameters) ? parsed.parameters : [],
        doctorQuestions: Array.isArray(parsed.doctorQuestions) ? parsed.doctorQuestions : [],
      });
    } catch (err) {
      const normalized = normalizeGeminiError(err);
      res.status(normalized.status).json({ error: normalized.message });
    }
  });

  // Food & Indian Home-Cooking Approximate Nutrition Estimation
  app.post('/api/gemini/estimate-food', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        description?: unknown;
        quantity?: unknown;
        imageBase64?: unknown;
        imageMimeType?: unknown;
      };

      const description = typeof body?.description === 'string' ? body.description.trim() : '';
      const quantity = typeof body?.quantity === 'string' ? body.quantity.trim() : '1 standard serving';
      const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
      const imageMimeType = typeof body?.imageMimeType === 'string' ? body.imageMimeType.toLowerCase() : '';

      if (!description && !imageBase64) {
        res.status(400).json({ error: 'Please describe your meal or attach a meal photo.' });
        return;
      }
      if (description.length > 500) {
        res.status(400).json({ error: 'Meal description is too long.' });
        return;
      }

      const inputBlocks: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
      > = [];

      if (imageBase64 && imageMimeType) {
        if (!ALLOWED_IMAGE_MIME_TYPES.has(imageMimeType)) {
          res.status(400).json({ error: 'Unsupported meal photo format.' });
          return;
        }
        if (imageBase64.length > MAX_BASE64_LENGTH) {
          res.status(400).json({ error: 'Meal photo exceeds the 10 MB limit.' });
          return;
        }
        inputBlocks.push({
          type: 'image',
          mime_type: imageMimeType === 'image/jpg' ? 'image/jpeg' : imageMimeType,
          data: imageBase64,
        });
      }

      inputBlocks.push({
        type: 'text',
        text: `Estimate approximate Indian home-cooking nutrition for: "${description || 'Indian homemade meal'}" (portion: "${quantity || '1 standard serving'}"). Provide conservative, realistic approximate numbers.`,
      });

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: inputBlocks,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              foodName: { type: 'string' },
              calories: { type: 'number' },
              protein: { type: 'number' },
              carbs: { type: 'number' },
              fat: { type: 'number' },
              fibre: { type: 'number' },
            },
            required: ['foodName', 'calories', 'protein', 'carbs', 'fat', 'fibre'],
          },
        },
      });

      const parsed = extractJsonObject(interaction.output_text || '{}');
      res.json({
        foodName:
          typeof parsed.foodName === 'string' && parsed.foodName.trim()
            ? parsed.foodName
            : description || 'Indian homemade meal',
        calories: Math.round(Number(parsed.calories) || 280),
        protein: Math.round(Number(parsed.protein) || 9),
        carbs: Math.round(Number(parsed.carbs) || 40),
        fat: Math.round(Number(parsed.fat) || 8),
        fibre: Math.round(Number(parsed.fibre) || 5),
      });
    } catch (err) {
      const normalized = normalizeGeminiError(err);
      res.status(normalized.status).json({ error: normalized.message });
    }
  });

  // Automatic Day-Themed Milestone Emails via Resend API (mirrors Vercel Serverless Function)
  app.all('/api/send-celebration-email', async (req: Request, res: Response) => {
    const vercelRes = {
      status(code: number) {
        res.status(code);
        return vercelRes;
      },
      json(payload: unknown) {
        res.json(payload);
      },
      setHeader(name: string, value: string) {
        res.setHeader(name, value);
      },
    };
    await sendCelebrationEmailHandler(
      {
        method: req.method,
        body: req.body,
        headers: req.headers as Record<string, string | string[] | undefined>,
      },
      vercelRes
    );
  });

  // Server-side Background Web Push via Firebase Admin SDK (mirrors Vercel Serverless Function)
  app.all('/api/send-push', async (req: Request, res: Response) => {
    const vercelRes = {
      status(code: number) {
        res.status(code);
        return vercelRes;
      },
      json(payload: unknown) {
        res.json(payload);
      },
      setHeader(name: string, value: string) {
        res.setHeader(name, value);
      },
    };
    await sendPushHandler(
      {
        method: req.method,
        body: req.body,
        query: req.query as Record<string, string | string[] | undefined>,
        headers: req.headers as Record<string, string | string[] | undefined>,
      },
      vercelRes
    );
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MAHA server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
