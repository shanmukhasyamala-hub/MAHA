import type { HealthReportParameter, MahaUserData, PendingAIAction } from '../types/maha';

export const CONNECTION_ERROR_MESSAGE =
  'Could not connect to MAHA AI right now. Please try again in a moment.';

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const errMsg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : CONNECTION_ERROR_MESSAGE;
    throw new Error(errMsg);
  }
  return data as T;
}

function buildCompactContext(userData: MahaUserData): string {
  const { profile, medicines, appointments, tasks, sankalps } = userData;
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
    `User: ${profile.nickname || profile.name} (DOB: ${profile.dateOfBirth}, Diet: ${profile.dietaryPreference}).`,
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

export async function testGeminiConnection(): Promise<
  { ok: true; message: string; modelUsed: string } | { ok: false; error: string }
> {
  try {
    const res = await postJson<{ ok: true; message: string; modelUsed: string }>(
      '/api/gemini/test'
    );
    return res;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : CONNECTION_ERROR_MESSAGE,
    };
  }
}

export async function sendMahaAssistantMessage(params: {
  userPrompt: string;
  userData: MahaUserData;
  attachment?: { base64: string; mimeType: string; fileName: string };
}): Promise<{ text: string; proposedActions: PendingAIAction[] }> {
  return sendMahaAIChat({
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
  userText: string;
  userData: MahaUserData;
  attachment?: { base64: string; mimeType: string; name: string };
}): Promise<{ text: string; proposedActions: PendingAIAction[] }> {
  return postJson<{ text: string; proposedActions: PendingAIAction[] }>('/api/gemini/chat', {
    userText: params.userText,
    contextSummary: buildCompactContext(params.userData),
    attachment: params.attachment,
  });
}

export async function analyzeMedicalReportWithAI(params: {
  reportTitle: string;
  base64?: string;
  mimeType?: string;
  rawNotes?: string;
}): Promise<{
  summary: string;
  parameters: HealthReportParameter[];
  doctorQuestions: string[];
}> {
  return postJson<{
    summary: string;
    parameters: HealthReportParameter[];
    doctorQuestions: string[];
  }>('/api/gemini/analyze-report', {
    reportTitle: params.reportTitle,
    base64: params.base64,
    mimeType: params.mimeType,
    rawNotes: params.rawNotes,
  });
}

export async function estimateFoodNutritionWithAI(params: {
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
  return postJson<{
    foodName: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre: number;
  }>('/api/gemini/estimate-food', {
    description: params.description,
    quantity: params.quantity,
    imageBase64: params.imageBase64,
    imageMimeType: params.imageMimeType,
  });
}
