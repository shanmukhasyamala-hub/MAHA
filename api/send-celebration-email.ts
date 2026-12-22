import nodemailer from 'nodemailer';

export interface EmailThemeMetadata {
  themeName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  goldBorder?: string;
  blessingHeader?: string;
  deityName?: string;
  symbol?: string;
}

export interface CelebrationEmailRequest {
  userId?: string;
  recipients?: string[];
  recipientEmails?: string[];
  recipientNames?: Record<string, string>;
  memberName?: string;
  milestoneTitle?: string;
  points?: number;
  dayThemeKey?: string | number;
  notificationLanguage?: 'en' | 'te' | 'te-rom';
  cheerDocId?: string;
  replyTo?: string;
  theme?: EmailThemeMetadata;
  themeName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
}

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

interface EmailThemeStyle {
  dayKey: string;
  themeName: string;
  primaryColor: string;
  secondaryColor: string;
  headerBg: string;
  accentColor: string;
  goldBorder: string;
  backgroundColor: string;
  cardBg: string;
  textColor: string;
  blessingHeader: string;
  deityName: string;
  symbol: string;
}

const DAY_EMAIL_THEMES: Record<string, EmailThemeStyle> = {
  monday: {
    dayKey: 'monday',
    themeName: 'Lord Shiva • Somavaram',
    primaryColor: '#1F2A56',
    secondaryColor: '#2E4380',
    headerBg: '#1F2A56',
    accentColor: '#3B5998',
    goldBorder: '#C9D6F2',
    backgroundColor: '#EEF3FC',
    cardBg: '#F6F9FF',
    textColor: '#1E2438',
    blessingHeader: 'Om Namah Shivaya • Somavaram',
    deityName: 'Lord Shiva',
    symbol: '🔱',
  },
  tuesday: {
    dayKey: 'tuesday',
    themeName: 'Lord Hanuman • Mangalavaram',
    primaryColor: '#8A2B0E',
    secondaryColor: '#B83F16',
    headerBg: '#8A2B0E',
    accentColor: '#D94E1F',
    goldBorder: '#F3B664',
    backgroundColor: '#FBF0E6',
    cardBg: '#FFF8F1',
    textColor: '#2B1912',
    blessingHeader: 'Jai Sri Ram • Mangalavaram',
    deityName: 'Lord Hanuman',
    symbol: '🪔',
  },
  wednesday: {
    dayKey: 'wednesday',
    themeName: 'Lord Vinayaka • Budhavaram',
    primaryColor: '#1B4D2E',
    secondaryColor: '#2A6F44',
    headerBg: '#1B4D2E',
    accentColor: '#2E7D4F',
    goldBorder: '#E5A93C',
    backgroundColor: '#ECF7F0',
    cardBg: '#F4FBF6',
    textColor: '#172A1E',
    blessingHeader: 'Om Gam Ganapataye Namah • Budhavaram',
    deityName: 'Lord Vinayaka',
    symbol: '🌺',
  },
  thursday: {
    dayKey: 'thursday',
    themeName: 'Sri Sai Baba • Guruvaram',
    primaryColor: '#6E4812',
    secondaryColor: '#9C681B',
    headerBg: '#6E4812',
    accentColor: '#B87A1E',
    goldBorder: '#E7C16B',
    backgroundColor: '#FAF3E3',
    cardBg: '#FFFBF2',
    textColor: '#2A2013',
    blessingHeader: 'Om Sai Ram • Guruvaram',
    deityName: 'Sri Sai Baba',
    symbol: '✨',
  },
  friday: {
    dayKey: 'friday',
    themeName: 'Goddess Lakshmi Devi • Shukravaram',
    primaryColor: '#6D192B',
    secondaryColor: '#9B243E',
    headerBg: '#6D192B',
    accentColor: '#B52B49',
    goldBorder: '#E4B858',
    backgroundColor: '#F9ECEF',
    cardBg: '#FFF6F8',
    textColor: '#28151B',
    blessingHeader: 'Sri Mahalakshmi Namostute • Shukravaram',
    deityName: 'Goddess Lakshmi Devi',
    symbol: '🪷',
  },
  saturday: {
    dayKey: 'saturday',
    themeName: 'Lord Venkateswara Swamy • Shanivaram',
    primaryColor: '#3D1D5C',
    secondaryColor: '#5B2D87',
    headerBg: '#3D1D5C',
    accentColor: '#6E3AA1',
    goldBorder: '#E4B858',
    backgroundColor: '#F3ECF9',
    cardBg: '#FAF5FF',
    textColor: '#231632',
    blessingHeader: 'Govinda Govinda • Shanivaram',
    deityName: 'Lord Venkateswara Swamy',
    symbol: '🙏',
  },
  sunday: {
    dayKey: 'sunday',
    themeName: 'Lord Surya Narayana • Adivaram',
    primaryColor: '#8C3B0B',
    secondaryColor: '#C45A12',
    headerBg: '#8C3B0B',
    accentColor: '#D96B16',
    goldBorder: '#F4C451',
    backgroundColor: '#FCF2E6',
    cardBg: '#FFF9F0',
    textColor: '#2B1B10',
    blessingHeader: 'Om Suryaya Namah • Adivaram',
    deityName: 'Lord Surya Narayana',
    symbol: '☀️',
  },
};

const INDEX_TO_DAY_KEY = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const SAFE_COLOR_REGEX =
  /^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;

export function sanitizeCssColor(value: string | undefined, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return SAFE_COLOR_REGEX.test(trimmed) ? trimmed : fallback;
}

export function resolveEmailTheme(
  dayThemeKey?: string | number,
  overrides?: EmailThemeMetadata
): EmailThemeStyle {
  let base: EmailThemeStyle;
  if (typeof dayThemeKey === 'number' && dayThemeKey >= 0 && dayThemeKey <= 6) {
    base = DAY_EMAIL_THEMES[INDEX_TO_DAY_KEY[dayThemeKey]] || DAY_EMAIL_THEMES.friday;
  } else {
    const normalized = String(dayThemeKey || '').trim().toLowerCase();
    if (normalized in DAY_EMAIL_THEMES) {
      base = DAY_EMAIL_THEMES[normalized];
    } else {
      const num = Number(normalized);
      if (!Number.isNaN(num) && num >= 0 && num <= 6 && normalized !== '') {
        base = DAY_EMAIL_THEMES[INDEX_TO_DAY_KEY[num]] || DAY_EMAIL_THEMES.friday;
      } else {
        base = DAY_EMAIL_THEMES[INDEX_TO_DAY_KEY[new Date().getDay()]] || DAY_EMAIL_THEMES.friday;
      }
    }
  }

  if (!overrides) return base;

  const primaryColor = sanitizeCssColor(overrides.primaryColor, base.primaryColor);
  const secondaryColor = sanitizeCssColor(overrides.secondaryColor, base.secondaryColor);
  const accentColor = sanitizeCssColor(overrides.accentColor, base.accentColor);
  const backgroundColor = sanitizeCssColor(overrides.backgroundColor, base.backgroundColor);
  const textColor = sanitizeCssColor(overrides.textColor, base.textColor);
  const goldBorder = sanitizeCssColor(overrides.goldBorder, base.goldBorder);

  return {
    ...base,
    themeName:
      typeof overrides.themeName === 'string' && overrides.themeName.trim()
        ? overrides.themeName.trim().slice(0, 80)
        : base.themeName,
    primaryColor,
    secondaryColor,
    headerBg: primaryColor,
    accentColor,
    goldBorder,
    backgroundColor,
    cardBg: backgroundColor,
    textColor,
    blessingHeader:
      typeof overrides.blessingHeader === 'string' && overrides.blessingHeader.trim()
        ? overrides.blessingHeader.trim().slice(0, 100)
        : base.blessingHeader,
    deityName:
      typeof overrides.deityName === 'string' && overrides.deityName.trim()
        ? overrides.deityName.trim().slice(0, 60)
        : base.deityName,
    symbol:
      typeof overrides.symbol === 'string' && overrides.symbol.trim()
        ? overrides.symbol.trim().slice(0, 8)
        : base.symbol,
  };
}

export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeAppUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return trimmed;
  }
  return 'https://maha-beta-seven.vercel.app';
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function buildCelebrationEmailHtml(params: {
  memberName: string;
  milestoneTitle: string;
  points: number;
  dayThemeKey?: string | number;
  notificationLanguage: 'en' | 'te' | 'te-rom';
  congratsUrl: string;
  theme?: EmailThemeMetadata;
}): { subject: string; html: string } {
  const theme = resolveEmailTheme(params.dayThemeKey, params.theme);
  const safeMember = escapeHtml(params.memberName);
  const safeMilestone = escapeHtml(params.milestoneTitle);
  const safePoints = Math.max(0, Math.round(Number(params.points) || 0));
  const safeUrl = escapeHtml(params.congratsUrl);
  const safeThemeName = escapeHtml(theme.themeName);
  const safeBlessing = escapeHtml(theme.blessingHeader);

  const subtitle =
    params.notificationLanguage === 'te'
      ? `${safeMember} MAHA లో ఒక అందమైన మైలురాయిని సాధించారు!`
      : params.notificationLanguage === 'te-rom'
        ? `${safeMember} MAHA lo oka manchi milestone achieve chesaru!`
        : `${safeMember} just achieved a wonderful milestone on MAHA!`;

  const subject = `${theme.symbol} ${params.memberName} unlocked "${params.milestoneTitle}" on MAHA!`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${theme.backgroundColor};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${theme.textColor};">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;background-color:${theme.backgroundColor};">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:22px;overflow:hidden;border:2px solid ${theme.goldBorder};box-shadow:0 12px 32px rgba(35,24,21,0.14),0 0 0 3px ${theme.accentColor}22;">
            <tr>
              <td style="background-color:${theme.primaryColor};background-image:linear-gradient(135deg,${theme.primaryColor} 0%,${theme.secondaryColor} 100%);padding:30px 24px 26px;text-align:center;color:#FFFFFF;border-bottom:4px solid ${theme.goldBorder};">
                <div style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:rgba(255,255,255,0.14);border:1px solid ${theme.goldBorder};font-size:11px;letter-spacing:1.1px;text-transform:uppercase;color:#FFE7A8;font-weight:700;margin-bottom:12px;">
                  ${theme.symbol} &nbsp;${safeThemeName}
                </div>
                <p style="margin:0;font-size:12px;letter-spacing:0.8px;color:#FFE7A8;font-weight:600;">
                  ${safeBlessing}
                </p>
                <h1 style="margin:10px 0 6px;font-size:25px;line-height:1.25;font-weight:800;color:#FFFFFF;">
                  Celebrate with ${safeMember}!
                </h1>
                <p style="margin:0;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,0.9);">
                  ${subtitle}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 24px;background-color:${theme.cardBg};">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFFFFF;border:2px solid ${theme.goldBorder};border-radius:16px;padding:22px 18px;text-align:center;box-shadow:0 6px 18px rgba(35,24,21,0.06);">
                  <tr>
                    <td>
                      <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:${theme.accentColor}1A;border:1px solid ${theme.accentColor}44;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:${theme.accentColor};font-weight:800;">
                        ✦ Shakti Milestone Unlocked
                      </div>
                      <h2 style="margin:12px 0 6px;font-size:22px;line-height:1.3;color:${theme.textColor};font-weight:800;">
                        ${safeMilestone}
                      </h2>
                      <p style="margin:4px 0 0;font-size:15px;color:${theme.accentColor};font-weight:700;">
                        ✦ ${safePoints.toLocaleString('en-IN')} Shakti Points
                      </p>
                    </td>
                  </tr>
                </table>

                <p style="margin:20px 0 22px;font-size:14px;line-height:1.65;color:${theme.textColor};text-align:center;">
                  Tap the button below to send a warm note of encouragement to <strong>${safeMember}</strong>. Your message will appear live on ${safeMember}&apos;s MAHA companion and be read aloud with love!
                </p>

                <div style="text-align:center;">
                  <a href="${safeUrl}" style="display:inline-block;background-color:${theme.accentColor};background-image:linear-gradient(135deg,${theme.accentColor} 0%,${theme.primaryColor} 100%);color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:800;padding:14px 30px;border-radius:14px;border:2px solid ${theme.goldBorder};box-shadow:0 6px 16px ${theme.primaryColor}40;">
                    Congratulate ${safeMember} &bull; Send a Reply
                  </a>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;background-color:#FAF5EE;text-align:center;font-size:11px;line-height:1.5;color:#6E5C56;border-top:1px solid #ECE2D6;">
                Sent with care by <strong>MAHA — Personal AI Life Companion</strong>.<br />
                Only this joyful milestone is shared. Private health, medicine &amp; diary logs always stay private.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html };
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, sent: [], failed: [], error: 'Method not allowed. Use POST.' });
    return;
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();

  if (!gmailUser || !gmailAppPassword) {
    res.status(503).json({
      ok: false,
      skipped: true,
      sent: [],
      failed: [],
      error: 'GMAIL_USER and GMAIL_APP_PASSWORD are not configured on the server yet.',
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object'
    ? req.body
    : {}) as CelebrationEmailRequest;

  const userId = typeof body.userId === 'string' ? body.userId.trim().slice(0, 128) : '';
  const memberName =
    typeof body.memberName === 'string' && body.memberName.trim()
      ? body.memberName.trim().slice(0, 80)
      : 'Amma';
  const milestoneTitle =
    typeof body.milestoneTitle === 'string' && body.milestoneTitle.trim()
      ? body.milestoneTitle.trim().slice(0, 160)
      : 'Shakti Milestone';
  const points = Number(body.points) || 0;
  const cheerDocId =
    typeof body.cheerDocId === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(body.cheerDocId.trim())
      ? body.cheerDocId.trim()
      : `cheer_${Date.now()}`;
  const notificationLanguage: 'en' | 'te' | 'te-rom' =
    body.notificationLanguage === 'te' || body.notificationLanguage === 'te-rom'
      ? body.notificationLanguage
      : 'en';

  const cleanReplyTo =
    typeof body.replyTo === 'string' && EMAIL_REGEX.test(body.replyTo.trim())
      ? body.replyTo.trim()
      : undefined;

  const rawRecipients = [
    ...(Array.isArray(body.recipients) ? body.recipients : []),
    ...(Array.isArray(body.recipientEmails) ? body.recipientEmails : []),
  ];
  const validRecipients = Array.from(
    new Set(
      rawRecipients
        .filter((e): e is string => typeof e === 'string')
        .map((e) => e.trim().toLowerCase())
        .filter((e) => EMAIL_REGEX.test(e))
    )
  ).slice(0, 25);

  if (!userId || validRecipients.length === 0) {
    res.status(400).json({
      ok: false,
      sent: [],
      failed: [],
      error: 'Please provide userId and at least one valid recipient email.',
    });
    return;
  }

  const hostHeader = req.headers?.['x-forwarded-host'] || req.headers?.host;
  const protoHeader = req.headers?.['x-forwarded-proto'] || 'https';
  const inferredOrigin =
    typeof hostHeader === 'string' && hostHeader.trim()
      ? `${Array.isArray(protoHeader) ? protoHeader[0] : protoHeader}://${hostHeader.trim()}`
      : '';

  const appUrl = sanitizeAppUrl(
    process.env.VITE_APP_URL || process.env.APP_URL || inferredOrigin
  );

  const themeOverrides: EmailThemeMetadata = {
    ...(body.theme && typeof body.theme === 'object' ? body.theme : {}),
    themeName: body.theme?.themeName ?? body.themeName,
    primaryColor: body.theme?.primaryColor ?? body.primaryColor,
    secondaryColor: body.theme?.secondaryColor ?? body.secondaryColor,
    backgroundColor: body.theme?.backgroundColor ?? body.backgroundColor,
    textColor: body.theme?.textColor ?? body.textColor,
    accentColor: body.theme?.accentColor ?? body.accentColor,
  };
  const resolvedTheme = resolveEmailTheme(body.dayThemeKey, themeOverrides);

  const nameMap =
    body.recipientNames && typeof body.recipientNames === 'object' ? body.recipientNames : {};

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  const sent: string[] = [];
  const failed: Array<{ email: string; error: string }> = [];

  for (const email of validRecipients) {
    const contactName =
      typeof nameMap[email] === 'string' && nameMap[email].trim()
        ? nameMap[email].trim().slice(0, 60)
        : email.split('@')[0];

    const query = new URLSearchParams({
      uid: userId,
      celebrationId: cheerDocId,
      from: contactName,
      lang: notificationLanguage,
      milestone: milestoneTitle,
      day: resolvedTheme.dayKey,
      member: memberName,
      points: String(Math.max(0, Math.round(points))),
    });
    const congratsUrl = `${appUrl}/congrats?${query.toString()}`;

    const { subject, html } = buildCelebrationEmailHtml({
      memberName,
      milestoneTitle,
      points,
      dayThemeKey: resolvedTheme.dayKey,
      notificationLanguage,
      congratsUrl,
      theme: themeOverrides,
    });

    try {
      await transporter.sendMail({
        from: `MAHA Companion <${gmailUser}>`,
        to: email,
        ...(cleanReplyTo ? { replyTo: cleanReplyTo } : {}),
        subject,
        html,
      });
      sent.push(email);
    } catch (err) {
      failed.push({
        email,
        error: err instanceof Error ? err.message : 'Unable to send email via Gmail SMTP.',
      });
    }
  }

  console.info('[MAHA Celebration Email] Gmail SMTP delivery summary:', {
    sentCount: sent.length,
    failedCount: failed.length,
    sent,
    failed,
  });

  res.status(sent.length > 0 ? 200 : 502).json({
    ok: sent.length > 0,
    sent,
    failed,
    sentCount: sent.length,
    total: validRecipients.length,
    error:
      sent.length === 0
        ? failed[0]?.error || 'No celebration emails could be delivered via Gmail SMTP.'
        : undefined,
  });
}
