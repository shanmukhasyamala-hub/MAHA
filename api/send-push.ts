import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

export interface SendPushRequestBody {
  userId?: string;
  title?: string;
  body?: string;
  icon?: string;
  url?: string;
}

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

const DAY_HEADERS = [
  'Adivaram • Om Suryaya Namah',
  'Somavaram Reminder • Om Namah Shivaya',
  'Mangalavaram • Jai Hanuman',
  'Budhavaram • Om Gam Ganapataye',
  'Guruvaram • Om Sai Ram',
  'Shukravaram • Sri Mahalakshmi',
  'Shanivaram • Govinda Govinda',
];

const DAY_ICONS = [
  '/assets/deities/sunday-avatar.png',
  '/assets/deities/monday-avatar.png',
  '/assets/deities/tuesday-avatar.png',
  '/assets/deities/wednesday-avatar.png',
  '/assets/deities/thursday-avatar.png',
  '/assets/deities/friday-avatar.png',
  '/assets/deities/saturday-avatar.png',
];

const INVALID_FCM_ERROR_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/mismatched-credential',
  'messaging/invalid-argument',
]);

export function isInvalidFcmTokenError(code?: string): boolean {
  return Boolean(code && INVALID_FCM_ERROR_CODES.has(code));
}

function sanitizeOrigin(rawOrigin: string): string {
  const trimmed = (rawOrigin || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return trimmed;
  }
  return 'https://maha-beta-seven.vercel.app';
}

/**
 * Ensures push notification links and icon URLs stay strictly on the app's own origin
 * (blocking `javascript:`, `data:`, and external open-redirect URLs).
 */
export function sanitizePushLink(rawUrl: string | undefined, appOrigin: string): string {
  const origin = sanitizeOrigin(appOrigin);
  const originUrl = new URL(origin);
  const candidate = (rawUrl || '').trim();
  if (!candidate) return `${origin}/`;
  if (candidate.startsWith('/') && !candidate.startsWith('//')) {
    return `${origin}${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.origin === originUrl.origin
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall back to app root
  }
  return `${origin}/`;
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;

  let jsonText = raw;
  if (!raw.startsWith('{')) {
    try {
      jsonText = Buffer.from(raw, 'base64').toString('utf8');
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(jsonText) as ServiceAccount & {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
    const projectId = parsed.projectId || parsed.project_id;
    const clientEmail = parsed.clientEmail || parsed.client_email;
    const privateKeyRaw = parsed.privateKey || parsed.private_key;
    if (!projectId || !clientEmail || !privateKeyRaw) return null;

    return {
      projectId,
      clientEmail,
      privateKey: privateKeyRaw.replace(/\\n/g, '\n'),
    };
  } catch {
    return null;
  }
}

let cachedAdminApp: App | null = null;

function getFirebaseAdminApp(): App | null {
  if (cachedAdminApp) return cachedAdminApp;
  const existing = getApps();
  if (existing.length > 0) {
    cachedAdminApp = existing[0];
    return cachedAdminApp;
  }
  const serviceAccount = parseServiceAccountFromEnv();
  if (!serviceAccount) return null;
  cachedAdminApp = initializeApp({
    credential: cert(serviceAccount),
  });
  return cachedAdminApp;
}

const VALID_UID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;

async function sendMulticastToUser(params: {
  adminApp: App;
  userId: string;
  title: string;
  body: string;
  iconUrl: string;
  badgeUrl: string;
  linkUrl: string;
}): Promise<{
  sentCount: number;
  failedCount: number;
  removedTokens: number;
  totalTokens: number;
}> {
  const db = getFirestore(params.adminApp);
  const messaging = getMessaging(params.adminApp);

  const tokensCol = db.collection('users').doc(params.userId).collection('fcmTokens');
  const snap = await tokensCol.get();

  const tokenToDocIds = new Map<string, string[]>();
  snap.forEach((docSnap) => {
    const data = docSnap.data() as { token?: string } | undefined;
    const token = (typeof data?.token === 'string' && data.token.trim()) || docSnap.id;
    if (!token) return;
    const list = tokenToDocIds.get(token) ?? [];
    list.push(docSnap.id);
    tokenToDocIds.set(token, list);
  });

  const tokens = Array.from(tokenToDocIds.keys());
  if (tokens.length === 0) {
    return { sentCount: 0, failedCount: 0, removedTokens: 0, totalTokens: 0 };
  }

  let sentCount = 0;
  let failedCount = 0;
  const invalidTokens: string[] = [];

  // Firebase sendEachForMulticast accepts up to 500 tokens per call
  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500);
    const batchRes = await messaging.sendEachForMulticast({
      tokens: chunk,
      notification: {
        title: params.title,
        body: params.body,
      },
      webpush: {
        notification: {
          title: params.title,
          body: params.body,
          icon: params.iconUrl,
          badge: params.badgeUrl,
        },
        fcmOptions: {
          link: params.linkUrl,
        },
      },
      data: {
        title: params.title,
        body: params.body,
        icon: params.iconUrl,
        url: params.linkUrl,
      },
    });

    sentCount += batchRes.successCount;
    failedCount += batchRes.failureCount;

    batchRes.responses.forEach((resp, idx) => {
      if (!resp.success && isInvalidFcmTokenError(resp.error?.code)) {
        invalidTokens.push(chunk[idx]);
      }
    });
  }

  // Automatically remove any expired or invalid FCM tokens returned by Firebase
  let removedTokens = 0;
  if (invalidTokens.length > 0) {
    const deletions: Array<Promise<unknown>> = [];
    for (const badToken of invalidTokens) {
      const docIds = tokenToDocIds.get(badToken) ?? [badToken];
      for (const docId of docIds) {
        deletions.push(
          tokensCol
            .doc(docId)
            .delete()
            .then(() => {
              removedTokens += 1;
            })
            .catch(() => {})
        );
      }
    }
    await Promise.all(deletions);
  }

  return {
    sentCount,
    failedCount,
    removedTokens,
    totalTokens: tokens.length,
  };
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed. Use POST or GET.' });
    return;
  }

  // Protect scheduled Vercel Cron GET triggers with CRON_SECRET
  if (req.method === 'GET') {
    const cronSecret = process.env.CRON_SECRET?.trim();
    const authHeader = String(req.headers?.authorization || '');
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      res.status(401).json({ ok: false, error: 'Unauthorized scheduled trigger.' });
      return;
    }
  }

  const adminApp = getFirebaseAdminApp();
  if (!adminApp) {
    res.status(503).json({
      ok: false,
      skipped: true,
      error: 'FIREBASE_SERVICE_ACCOUNT is not configured on the server yet.',
    });
    return;
  }

  const hostHeader = req.headers?.['x-forwarded-host'] || req.headers?.host;
  const protoHeader = req.headers?.['x-forwarded-proto'] || 'https';
  const inferredOrigin =
    typeof hostHeader === 'string' && hostHeader.trim()
      ? `${Array.isArray(protoHeader) ? protoHeader[0] : protoHeader}://${hostHeader.trim()}`
      : '';
  const appOrigin = sanitizeOrigin(
    process.env.VITE_APP_URL || process.env.APP_URL || inferredOrigin
  );

  const dayIdx = new Date().getDay();
  const defaultTitle = DAY_HEADERS[dayIdx] || 'MAHA Reminder';
  const defaultIconPath = DAY_ICONS[dayIdx] || '/pwa-192x192.png';

  const rawBody = (
    req.method === 'POST' && req.body && typeof req.body === 'object' ? req.body : {}
  ) as SendPushRequestBody;
  const queryUserId =
    typeof req.query?.userId === 'string' ? req.query.userId.trim() : '';

  const userId = (typeof rawBody.userId === 'string' ? rawBody.userId.trim() : '') || queryUserId;
  const title =
    (typeof rawBody.title === 'string' && rawBody.title.trim().slice(0, 120)) || defaultTitle;
  const body =
    (typeof rawBody.body === 'string' && rawBody.body.trim().slice(0, 300)) ||
    'Time to drink a glass of water and check in with MAHA!';
  const iconUrl = sanitizePushLink(
    typeof rawBody.icon === 'string' && rawBody.icon.trim() ? rawBody.icon.trim() : defaultIconPath,
    appOrigin
  );
  const badgeUrl = sanitizePushLink('/pwa-192x192.png', appOrigin);
  const linkUrl = sanitizePushLink(
    typeof rawBody.url === 'string' && rawBody.url.trim() ? rawBody.url.trim() : '/',
    appOrigin
  );

  // Skip local/demo accounts gracefully without failing
  if (
    userId &&
    (userId === 'demo' || userId.startsWith('demo-') || userId.startsWith('u_'))
  ) {
    res.status(200).json({
      ok: true,
      skipped: true,
      sentCount: 0,
      failedCount: 0,
      removedTokens: 0,
      totalTokens: 0,
    });
    return;
  }

  try {
    if (userId) {
      if (!VALID_UID_REGEX.test(userId)) {
        res.status(400).json({ ok: false, error: 'Invalid userId.' });
        return;
      }

      const summary = await sendMulticastToUser({
        adminApp,
        userId,
        title,
        body,
        iconUrl,
        badgeUrl,
        linkUrl,
      });

      res.status(200).json({ ok: true, ...summary });
      return;
    }

    // Scheduled GET trigger without a specific userId: notify all users with saved FCM tokens
    if (req.method === 'GET') {
      const db = getFirestore(adminApp);
      const usersSnap = await db.collection('users').limit(200).get();
      let sentCount = 0;
      let failedCount = 0;
      let removedTokens = 0;
      let totalTokens = 0;

      for (const userDoc of usersSnap.docs) {
        const result = await sendMulticastToUser({
          adminApp,
          userId: userDoc.id,
          title,
          body,
          iconUrl,
          badgeUrl,
          linkUrl,
        });
        sentCount += result.sentCount;
        failedCount += result.failedCount;
        removedTokens += result.removedTokens;
        totalTokens += result.totalTokens;
      }

      res.status(200).json({
        ok: true,
        sentCount,
        failedCount,
        removedTokens,
        totalTokens,
      });
      return;
    }

    res.status(400).json({ ok: false, error: 'Please provide a valid userId.' });
  } catch (err) {
    console.error('[MAHA /api/send-push] Push delivery failed:', err);
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to send Web Push notification.',
    });
  }
}
