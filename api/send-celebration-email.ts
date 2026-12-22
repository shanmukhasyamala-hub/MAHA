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
  headerBg: string;
  accentColor: string;
  goldBorder: string;
  cardBg: string;
  blessingHeader: string;
  deityName: string;
  symbol: string;
}

const DAY_EMAIL_THEMES: Record<string, EmailThemeStyle> = {
  monday: {
    dayKey: 'monday',
    headerBg: '#1F2A56',
    accentColor: '#3B5998',
    goldBorder: '#C9D6F2',
    cardBg: '#F6F9FF',
    blessingHeader: 'Om Namah Shivaya • Somavaram',
    deityName: 'Lord Shiva',
    symbol: '🔱',
  },
  tuesday: {
    dayKey: 'tuesday',
    headerBg: '#8A2B0E',
    accentColor: '#D94E1F',
    goldBorder: '#F3B664',
    cardBg: '#FFF8F1',
    blessingHeader: 'Jai Sri Ram • Mangalavaram',
    deityName: 'Lord Hanuman',
    symbol: '🪔',
  },
  wednesday: {
    dayKey: 'wednesday',
    headerBg: '#1B4D2E',
    accentColor: '#2E7D4F',
    goldBorder: '#E5A93C',
    cardBg: '#F4FBF6',
    blessingHeader: 'Om Gam Ganapataye Namah • Budhavaram',
    deityName: 'Lord Vinayaka',
    symbol: '🌺',
  },
  thursday: {
    dayKey: 'thursday',
    headerBg: '#6E4812',
    accentColor: '#B87A1E',
    goldBorder: '#E7C16B',
    cardBg: '#FFFBF2',
    blessingHeader: 'Om Sai Ram • Guruvaram',
    deityName: 'Sri Sai Baba',
    symbol: '✨',
  },
  friday: {
    dayKey: 'friday',
    headerBg: '#6D192B',
    accentColor: '#B52B49',
    goldBorder: '#E4B858',
    cardBg: '#FFF6F8',
    blessingHeader: 'Sri Mahalakshmi Namostute • Shukravaram',
    deityName: 'Goddess Lakshmi Devi',
    symbol: '🪷',
  },
  saturday: {
    dayKey: 'saturday',
    headerBg: '#3D1D5C',
    accentColor: '#6E3AA1',
    goldBorder: '#E4B858',
    cardBg: '#FAF5FF',
    blessingHeader: 'Govinda Govinda • Shanivaram',
    deityName: 'Lord Venkateswara Swamy',
    symbol: '🙏',
  },
  sunday: {
    dayKey: 'sunday',
    headerBg: '#8C3B0B',
    accentColor: '#D96B16',
    goldBorder: '#F4C451',
    cardBg: '#FFF9F0',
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

export function resolveEmailTheme(dayThemeKey?: string | number): EmailThemeStyle {
  if (typeof dayThemeKey === 'number' && dayThemeKey >= 0 && dayThemeKey <= 6) {
    return DAY_EMAIL_THEMES[INDEX_TO_DAY_KEY[dayThemeKey]] || DAY_EMAIL_THEMES.friday;
  }
  const normalized = String(dayThemeKey || '').trim().toLowerCase();
  if (normalized in DAY_EMAIL_THEMES) {
    return DAY_EMAIL_THEMES[normalized];
  }
  const num = Number(normalized);
  if (!Number.isNaN(num) && num >= 0 && num <= 6) {
    return DAY_EMAIL_THEMES[INDEX_TO_DAY_KEY[num]] || DAY_EMAIL_THEMES.friday;
  }
  return DAY_EMAIL_THEMES[INDEX_TO_DAY_KEY[new Date().getDay()]] || DAY_EMAIL_THEMES.friday;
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
  return 'https://maha-companion.vercel.app';
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function buildCelebrationEmailHtml(params: {
  memberName: string;
  milestoneTitle: string;
  points: number;
  dayThemeKey?: string | number;
  notificationLanguage: 'en' | 'te' | 'te-rom';
  congratsUrl: string;
}): { subject: string; html: string } {
  const theme = resolveEmailTheme(params.dayThemeKey);
  const safeMember = escapeHtml(params.memberName);
  const safeMilestone = escapeHtml(params.milestoneTitle);
  const safePoints = Math.max(0, Math.round(Number(params.points) || 0));
  const safeUrl = escapeHtml(params.congratsUrl);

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
  <body style="margin:0;padding:0;background-color:#F7F2EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#231815;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:2px solid ${theme.goldBorder};box-shadow:0 8px 24px rgba(35,24,21,0.08);">
            <tr>
              <td style="background-color:${theme.headerBg};padding:28px 24px;text-align:center;color:#FFFFFF;border-bottom:4px solid ${theme.goldBorder};">
                <div style="font-size:28px;line-height:1;margin-bottom:8px;">${theme.symbol}</div>
                <p style="margin:0;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#FFE7A8;font-weight:700;">
                  ${escapeHtml(theme.blessingHeader)}
                </p>
                <h1 style="margin:10px 0 4px;font-size:24px;line-height:1.25;font-weight:700;color:#FFFFFF;">
                  MAHA Family Celebration
                </h1>
                <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.88);">
                  ${subtitle}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 24px;background-color:${theme.cardBg};">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFFFFF;border:1.5px solid ${theme.goldBorder};border-radius:16px;padding:20px;text-align:center;">
                  <tr>
                    <td>
                      <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:${theme.accentColor};font-weight:700;">
                        Shakti Milestone Unlocked
                      </p>
                      <h2 style="margin:8px 0;font-size:22px;color:#231815;font-weight:700;">
                        ${safeMilestone}
                      </h2>
                      <p style="margin:6px 0 0;font-size:15px;color:#5A4741;font-weight:600;">
                        ✦ ${safePoints.toLocaleString('en-IN')} Shakti Points
                      </p>
                    </td>
                  </tr>
                </table>

                <p style="margin:20px 0 22px;font-size:14px;line-height:1.6;color:#463631;text-align:center;">
                  Tap the button below to send a warm note of encouragement. Your message will appear live on ${safeMember}'s MAHA companion and be spoken aloud with love!
                </p>

                <div style="text-align:center;">
                  <a href="${safeUrl}" style="display:inline-block;background-color:${theme.accentColor};color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:14px 28px;border-radius:12px;border:2px solid ${theme.goldBorder};">
                    Congratulate ${safeMember}
                  </a>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;background-color:#FAF5EE;text-align:center;font-size:11px;color:#7B6862;border-top:1px solid #ECE2D6;">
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
    res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
    return;
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || 'MAHA Companion <onboarding@resend.dev>';

  if (!resendApiKey) {
    res.status(503).json({
      ok: false,
      skipped: true,
      error: 'RESEND_API_KEY is not configured on the server yet.',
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
  const theme = resolveEmailTheme(body.dayThemeKey);
  const nameMap =
    body.recipientNames && typeof body.recipientNames === 'object' ? body.recipientNames : {};

  // Build one personalized email object per recipient so no one sees other recipients' addresses
  const batchPayloads = validRecipients.map((email) => {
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
      day: theme.dayKey,
      member: memberName,
      points: String(Math.max(0, Math.round(points))),
    });
    const congratsUrl = `${appUrl}/congrats?${query.toString()}`;

    const { subject, html } = buildCelebrationEmailHtml({
      memberName,
      milestoneTitle,
      points,
      dayThemeKey: theme.dayKey,
      notificationLanguage,
      congratsUrl,
    });

    return {
      email,
      payload: {
        from: fromEmail,
        to: [email],
        subject,
        html,
      },
    };
  });

  const sent: string[] = [];
  const failed: Array<{ email: string; error: string }> = [];

  // 1. Send all recipients together via Resend Batch API (`POST https://api.resend.com/emails/batch`)
  let batchHandled = false;
  try {
    const batchRes = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
        'x-batch-validation': 'permissive',
      },
      body: JSON.stringify(batchPayloads.map((item) => item.payload)),
    });

    const batchJson = (await batchRes.json().catch(() => ({}))) as {
      data?: Array<{ id?: string; error?: string }>;
      errors?: Array<{ index?: number; message?: string }>;
      message?: string;
    };

    if (batchRes.ok && Array.isArray(batchJson.data)) {
      batchHandled = true;
      const errorByIndex = new Map<number, string>();
      if (Array.isArray(batchJson.errors)) {
        for (const errItem of batchJson.errors) {
          if (typeof errItem?.index === 'number') {
            errorByIndex.set(errItem.index, errItem.message || 'Delivery failed');
          }
        }
      }

      batchPayloads.forEach((item, idx) => {
        const entry = batchJson.data?.[idx];
        const indexedErr = errorByIndex.get(idx);
        if (indexedErr) {
          failed.push({ email: item.email, error: indexedErr });
        } else if (entry && entry.id) {
          sent.push(item.email);
        } else {
          failed.push({
            email: item.email,
            error: entry?.error || batchJson.message || 'Recipient could not be delivered',
          });
        }
      });
    } else {
      console.warn('[MAHA Celebration Email] Resend batch returned non-OK, isolating per recipient:', {
        status: batchRes.status,
        message: batchJson.message,
      });
    }
  } catch (err) {
    console.warn('[MAHA Celebration Email] Resend batch network error, isolating per recipient:', err);
  }

  // 2. If Resend rejected the whole batch (e.g. sandbox blocking 1 external email while others are allowed),
  // send per-recipient individually so allowed addresses still succeed without aborting the batch.
  if (!batchHandled) {
    const individualResults = await Promise.allSettled(
      batchPayloads.map(async (item) => {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(item.payload),
        });
        const data = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
        if (r.ok) {
          return { email: item.email, ok: true as const };
        }
        return {
          email: item.email,
          ok: false as const,
          error: data.message || `Resend returned ${r.status}`,
        };
      })
    );

    individualResults.forEach((settled, idx) => {
      const email = batchPayloads[idx].email;
      if (settled.status === 'fulfilled') {
        if (settled.value.ok) {
          sent.push(email);
        } else {
          failed.push({ email, error: settled.value.error });
        }
      } else {
        failed.push({
          email,
          error:
            settled.reason instanceof Error
              ? settled.reason.message
              : 'Network error calling Resend API',
        });
      }
    });
  }

  console.info('[MAHA Celebration Email] Delivery summary:', {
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
    error: sent.length === 0 ? failed[0]?.error || 'No celebration emails could be delivered.' : undefined,
  });
}
