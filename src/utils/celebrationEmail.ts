import type {
  CelebrationContact,
  DayOfWeekIndex,
  NotificationLanguage,
} from '../types/maha';

const DAY_INDEX_TO_KEY: Record<DayOfWeekIndex, string> = {
  0: 'sunday',
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
  6: 'saturday',
};

const KEY_TO_DAY_INDEX: Record<string, DayOfWeekIndex> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export function resolveDayThemeKey(dayIndex: DayOfWeekIndex): string {
  return DAY_INDEX_TO_KEY[dayIndex] || 'friday';
}

export function parseDayThemeKey(raw?: string | null): DayOfWeekIndex {
  if (!raw) return new Date().getDay() as DayOfWeekIndex;
  const lower = raw.trim().toLowerCase();
  if (lower in KEY_TO_DAY_INDEX) {
    return KEY_TO_DAY_INDEX[lower];
  }
  const num = Number(lower);
  if (!Number.isNaN(num) && num >= 0 && num <= 6) {
    return num as DayOfWeekIndex;
  }
  return new Date().getDay() as DayOfWeekIndex;
}

/**
 * Formats an incoming family congratulations message strictly in the user's
 * isolated Notification Language (Roman Telugu, Telugu Script, or English).
 */
export function formatIncomingWishNotification(params: {
  senderName: string;
  optionalMessage?: string;
  language: NotificationLanguage;
}): string {
  const sender = (params.senderName || 'Family').trim();
  const extra = (params.optionalMessage || '').trim();

  if (params.language === 'te') {
    return extra
      ? `${sender} నీకు కంగ్రాట్స్ చెప్పింది! ${extra}`
      : `${sender} నీకు కంగ్రాట్స్ చెప్పింది!`;
  }

  if (params.language === 'te-rom') {
    return extra
      ? `${sender} niku congrats cheppindhi! ${extra}`
      : `${sender} niku congrats cheppindhi!`;
  }

  return extra
    ? `${sender} congratulated you! ${extra}`
    : `${sender} congratulated you!`;
}

export function buildCongratsReplyUrl(params: {
  appUrl: string;
  userId: string;
  cheerDocId: string;
  contactName: string;
  notificationLanguage: NotificationLanguage;
  milestoneTitle: string;
  dayThemeKey: string;
  memberName: string;
  points: number;
}): string {
  const base = params.appUrl.trim().replace(/\/+$/, '');
  const query = new URLSearchParams({
    uid: params.userId,
    celebrationId: params.cheerDocId,
    from: params.contactName,
    lang: params.notificationLanguage,
    milestone: params.milestoneTitle,
    day: params.dayThemeKey,
    member: params.memberName,
    points: String(Math.max(0, Math.round(params.points))),
  });
  return `${base}/congrats?${query.toString()}`;
}

export async function sendAutomaticCelebrationEmails(params: {
  userId: string;
  contacts: CelebrationContact[];
  memberName: string;
  milestoneTitle: string;
  points: number;
  dayThemeKey: string;
  notificationLanguage: NotificationLanguage;
  cheerDocId: string;
}): Promise<{ ok: boolean; sentCount: number; skipped?: boolean; error?: string }> {
  const enabledWithEmails = params.contacts.filter(
    (c) => c.enabled && typeof c.email === 'string' && c.email.trim().includes('@')
  );
  if (enabledWithEmails.length === 0) {
    return { ok: false, sentCount: 0, skipped: true };
  }

  const recipientEmails = enabledWithEmails.map((c) => c.email!.trim().toLowerCase());
  const recipientNames: Record<string, string> = {};
  for (const c of enabledWithEmails) {
    recipientNames[c.email!.trim().toLowerCase()] = c.name;
  }

  try {
    const res = await fetch('/api/send-celebration-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: params.userId,
        recipientEmails,
        recipientNames,
        memberName: params.memberName,
        milestoneTitle: params.milestoneTitle,
        points: params.points,
        dayThemeKey: params.dayThemeKey,
        notificationLanguage: params.notificationLanguage,
        cheerDocId: params.cheerDocId,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      sentCount?: number;
      skipped?: boolean;
      error?: string;
    };
    return {
      ok: Boolean(json.ok),
      sentCount: Number(json.sentCount) || 0,
      skipped: json.skipped,
      error: json.error,
    };
  } catch (err) {
    return {
      ok: false,
      sentCount: 0,
      error: err instanceof Error ? err.message : 'Unable to send celebration emails.',
    };
  }
}
