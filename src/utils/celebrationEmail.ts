import type {
  CelebrationContact,
  DayOfWeekIndex,
  NotificationLanguage,
} from '../types/maha';
import type { DeityTheme } from './deityThemes';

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

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Formats an incoming family wish for spoken Web Speech API readout.
 */
export function formatSpokenWishText(params: {
  senderName: string;
  optionalMessage?: string;
  milestoneTitle?: string;
  language: NotificationLanguage;
}): string {
  const sender = (params.senderName || 'Family').trim();
  const extra = (params.optionalMessage || '').trim();
  if (params.language === 'en') {
    const body = extra || `Congratulations on ${params.milestoneTitle || 'your milestone'}!`;
    return `New message from ${sender}: ${body}`;
  }
  return formatIncomingWishNotification({
    senderName: sender,
    optionalMessage: extra,
    language: params.language,
  });
}

export interface ActiveEmailThemePayload {
  themeName: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  goldBorder: string;
  blessingHeader: string;
  deityName: string;
}

/**
 * Extracts active MAHA theme colors & branding so Gmail celebration emails
 * match the user's current theme dynamically.
 */
export function buildEmailThemePayload(
  theme: DeityTheme,
  darkMode = false
): ActiveEmailThemePayload {
  const palette = darkMode ? theme.dark : theme.light;
  return {
    themeName: `${theme.deityName} • ${theme.englishDay} (${theme.teluguDay})`,
    primaryColor: palette.heroFrom,
    secondaryColor: palette.heroTo,
    backgroundColor: theme.light.tintBg,
    textColor: '#231815',
    accentColor: palette.accent,
    goldBorder: palette.goldAccent,
    blessingHeader: `${theme.greeting} • ${theme.teluguDay}`,
    deityName: theme.deityName,
  };
}

/**
 * Collects ALL valid email addresses from saved cheer contacts (deduplicated, trimmed, non-empty).
 */
export function collectCheerRecipientEmails(
  contacts: CelebrationContact[],
  onlyEnabled = true
): { recipients: string[]; recipientNames: Record<string, string> } {
  const seen = new Set<string>();
  const recipients: string[] = [];
  const recipientNames: Record<string, string> = {};

  for (const c of contacts || []) {
    if (onlyEnabled && c.enabled === false) continue;
    if (typeof c.email !== 'string') continue;
    const cleaned = c.email.trim().toLowerCase();
    if (!cleaned || !SIMPLE_EMAIL_REGEX.test(cleaned)) continue;
    if (seen.has(cleaned)) continue;
    seen.add(cleaned);
    recipients.push(cleaned);
    recipientNames[cleaned] = (c.name || '').trim() || cleaned.split('@')[0];
  }

  return { recipients, recipientNames };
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
  replyTo?: string;
  theme?: ActiveEmailThemePayload;
}): Promise<{
  ok: boolean;
  sent: string[];
  failed: Array<{ email: string; error: string }>;
  sentCount: number;
  total: number;
  skipped?: boolean;
  error?: string;
}> {
  const { recipients, recipientNames } = collectCheerRecipientEmails(params.contacts, true);
  if (recipients.length === 0) {
    return { ok: false, sent: [], failed: [], sentCount: 0, total: 0, skipped: true };
  }

  try {
    const res = await fetch('/api/send-celebration-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: params.userId,
        recipients,
        recipientEmails: recipients,
        recipientNames,
        memberName: params.memberName,
        milestoneTitle: params.milestoneTitle,
        points: params.points,
        dayThemeKey: params.dayThemeKey,
        notificationLanguage: params.notificationLanguage,
        cheerDocId: params.cheerDocId,
        replyTo: params.replyTo,
        theme: params.theme,
        ...(params.theme
          ? {
              themeName: params.theme.themeName,
              primaryColor: params.theme.primaryColor,
              secondaryColor: params.theme.secondaryColor,
              backgroundColor: params.theme.backgroundColor,
              textColor: params.theme.textColor,
              accentColor: params.theme.accentColor,
            }
          : {}),
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      sent?: string[];
      failed?: Array<{ email: string; error: string }>;
      sentCount?: number;
      total?: number;
      skipped?: boolean;
      error?: string;
    };
    const sent = Array.isArray(json.sent) ? json.sent : [];
    const failed = Array.isArray(json.failed) ? json.failed : [];
    const sentCount = typeof json.sentCount === 'number' ? json.sentCount : sent.length;
    return {
      ok: Boolean(json.ok),
      sent,
      failed,
      sentCount,
      total: typeof json.total === 'number' ? json.total : recipients.length,
      skipped: json.skipped,
      error: json.error,
    };
  } catch (err) {
    return {
      ok: false,
      sent: [],
      failed: recipients.map((email) => ({
        email,
        error: err instanceof Error ? err.message : 'Unable to send celebration emails.',
      })),
      sentCount: 0,
      total: recipients.length,
      error: err instanceof Error ? err.message : 'Unable to send celebration emails.',
    };
  }
}
