import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
  type Auth,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { getMessaging, getToken, isSupported, onMessage, type Messaging } from 'firebase/messaging';
import type {
  CelebrationContact,
  EmergencyContact,
  IncomingWish,
  MahaUserData,
  ShaktiAchievements,
} from '../types/maha';

// Public Firebase Web App config (Spark Plan — Auth + Firestore + FCM Web Push, NO Firebase Storage).
// Reads Vite env vars first, with the user's configured maha-7405d project as fallback.
const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const FIREBASE_WEB_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyCxK0f5d3jaGI6uo5A0l4klbwdY4S2vu2k',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'maha-7405d.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'maha-7405d',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'maha-7405d.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1055584008524',
  appId: env.VITE_FIREBASE_APP_ID || '1:1055584008524:web:00b668485c897a2c7e77e9',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-QMVHL45TVH',
};

export const FIREBASE_VAPID_KEY =
  env.VITE_FIREBASE_VAPID_KEY ||
  'BHVWratmP8zyg1p6GHrEVcErJViJPH6B5PVbyOUPTGIyDxM7_AZpXl4fCqQ_DAJba20g25rRRtsUwsmk83kB2po';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function isFirebaseReady(): boolean {
  return Boolean(FIREBASE_WEB_CONFIG.apiKey && FIREBASE_WEB_CONFIG.projectId);
}

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === 'undefined' || !isFirebaseReady()) return null;
  if (appInstance) return appInstance;
  try {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(FIREBASE_WEB_CONFIG);
    return appInstance;
  } catch {
    return null;
  }
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!authInstance) {
    authInstance = getAuth(app);
    setPersistence(authInstance, browserLocalPersistence).catch(() => {
      // Fallback to default persistence silently
    });
  }
  return authInstance;
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!dbInstance) {
    dbInstance = getFirestore(app);
  }
  return dbInstance;
}

export async function firebaseSignUpEmail(
  email: string,
  password: string,
  displayName: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName.trim()) {
      await firebaseUpdateProfile(cred.user, { displayName: displayName.trim() }).catch(() => {});
    }
    return { ok: true, user: cred.user };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to create account.';
    return { ok: false, error: cleanAuthError(msg) };
  }
}

export async function firebaseSignInEmail(
  email: string,
  password: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { ok: true, user: cred.user };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to sign in.';
    return { ok: false, error: cleanAuthError(msg) };
  }
}

export async function firebaseSignInGoogle(): Promise<
  { ok: true; user: User; redirected?: boolean } | { ok: false; error: string }
> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, user: cred.user };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : 'Google Sign-In did not complete.';
    // Clean fallback for mobile browsers where popups are blocked or unsupported
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      try {
        await signInWithRedirect(auth, provider);
        return { ok: false, error: 'Redirecting to Google Sign-In...' };
      } catch (redirErr) {
        const rMsg = redirErr instanceof Error ? redirErr.message : msg;
        return { ok: false, error: cleanAuthError(rMsg) };
      }
    }
    return { ok: false, error: cleanAuthError(msg) };
  }
}

export async function firebaseCheckGoogleRedirectResult(): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
}

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

export function clearPhoneRecaptcha(): void {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup errors
    }
    activeRecaptchaVerifier = null;
  }
}

export async function firebaseSendPhoneOtp(
  phoneE164: string,
  containerId = 'maha-recaptcha-container'
): Promise<{ ok: true; confirmationResult: ConfirmationResult } | { ok: false; error: string }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
  const cleaned = phoneE164.replace(/[^\d+]/g, '');
  if (!/^\+\d{10,15}$/.test(cleaned)) {
    return { ok: false, error: 'Please enter a valid mobile number with country code (e.g. +91 98480 12345).' };
  }
  try {
    clearPhoneRecaptcha();
    activeRecaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
    });
    const confirmationResult = await signInWithPhoneNumber(auth, cleaned, activeRecaptchaVerifier);
    return { ok: true, confirmationResult };
  } catch (err) {
    clearPhoneRecaptcha();
    const msg = err instanceof Error ? err.message : 'Unable to send OTP right now.';
    return { ok: false, error: cleanAuthError(msg) };
  }
}

export async function firebaseVerifyPhoneOtp(
  confirmationResult: ConfirmationResult,
  otpCode: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const trimmed = otpCode.replace(/\D/g, '');
  if (trimmed.length !== 6) {
    return { ok: false, error: 'Please enter the 6-digit OTP sent to your phone.' };
  }
  try {
    const cred = await confirmationResult.confirm(trimmed);
    clearPhoneRecaptcha();
    return { ok: true, user: cred.user };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid or expired OTP code.';
    return { ok: false, error: cleanAuthError(msg) };
  }
}

export async function firebaseSendPasswordReset(
  email: string
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: 'Firebase Auth is not initialized.' };
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return {
      ok: true,
      message: `Password reset email sent to ${email.trim()}. Please check your inbox.`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to send reset email.';
    return { ok: false, error: cleanAuthError(msg) };
  }
}

export async function firebaseSignOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await firebaseSignOut(auth);
  } catch {
    // Ignore sign-out errors
  }
}

export function subscribeFirebaseAuth(cb: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

/**
 * Cloud Firestore Per-User Sync (`users/{uid}/appState/main`)
 * Spark Plan friendly: stores structured data + compressed Base64 thumbnails (NO Firebase Storage).
 */
export async function loadUserDataFromFirestore(uid: string): Promise<MahaUserData | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'appState', 'main'));
    if (snap.exists()) {
      const payload = snap.data()?.data as MahaUserData | undefined;
      return payload ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveUserDataToFirestore(uid: string, data: MahaUserData): Promise<boolean> {
  const db = getFirebaseDb();
  if (!db) return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'appState', 'main'),
      {
        uid,
        data,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export async function syncEmergencyContactsToFirestore(
  uid: string,
  contacts: EmergencyContact[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !uid || uid.startsWith('demo-') || uid.startsWith('u_')) return;
  try {
    const colRef = collection(db, 'users', uid, 'emergencyContacts');
    const keepIds = new Set(contacts.map((c) => c.id));
    await Promise.all(
      contacts.map((c) =>
        setDoc(doc(colRef, c.id), { ...c, updatedAt: serverTimestamp() }, { merge: true })
      )
    );
    const existing = await getDocs(colRef);
    await Promise.all(
      existing.docs
        .filter((d) => !keepIds.has(d.id))
        .map((d) => deleteDoc(d.ref).catch(() => {}))
    );
  } catch {
    // Non-blocking sync; local state and appState/main remain authoritative
  }
}

export async function syncCelebrationContactsToFirestore(
  uid: string,
  contacts: CelebrationContact[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !uid || uid.startsWith('demo-') || uid.startsWith('u_')) return;
  try {
    const colRef = collection(db, 'users', uid, 'celebrationContacts');
    const keepIds = new Set(contacts.map((c) => c.id));
    await Promise.all(
      contacts.map((c) =>
        setDoc(doc(colRef, c.id), { ...c, updatedAt: serverTimestamp() }, { merge: true })
      )
    );
    const existing = await getDocs(colRef);
    await Promise.all(
      existing.docs
        .filter((d) => !keepIds.has(d.id))
        .map((d) => deleteDoc(d.ref).catch(() => {}))
    );
  } catch {
    // Non-blocking sync
  }
}

export async function syncAchievementsToFirestore(
  uid: string,
  achievements: ShaktiAchievements
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !uid || uid.startsWith('demo-') || uid.startsWith('u_')) return;
  try {
    await setDoc(
      doc(db, 'users', uid, 'achievements', 'summary'),
      { ...achievements, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch {
    // Non-blocking sync
  }
}

/**
 * Public two-way congratulations submission from `/congrats` (no login required).
 * Writes a validated wish document to `users/{uid}/incomingWishes/{wishId}`.
 */
export async function submitPublicCongratsWish(
  uid: string,
  payload: {
    senderName: string;
    optionalMessage?: string;
    milestoneTitle: string;
    dayThemeKey: string;
    celebrationId?: string;
  }
): Promise<{ ok: true; wishId: string; localOnly?: boolean } | { ok: false; error: string }> {
  const cleanUid = uid.trim();
  const senderName = payload.senderName.trim().slice(0, 80);
  const optionalMessage = (payload.optionalMessage || '').trim().slice(0, 280);
  const milestoneTitle = payload.milestoneTitle.trim().slice(0, 140) || 'Shakti Milestone';
  const dayThemeKey = payload.dayThemeKey.trim().slice(0, 24) || 'friday';
  const celebrationId = (payload.celebrationId || '').trim().slice(0, 80);

  if (!senderName) {
    return { ok: false, error: 'Please enter your name so they know who sent the wishes.' };
  }

  // Graceful local fallback for demo or preview links without a real cloud UID
  if (!cleanUid || cleanUid === 'demo' || cleanUid.startsWith('demo-') || cleanUid.startsWith('u_')) {
    return { ok: true, wishId: `local_wish_${Date.now()}`, localOnly: true };
  }

  const db = getFirebaseDb();
  if (!db) {
    return { ok: false, error: 'Cloud connection is currently unavailable. Please try again.' };
  }

  try {
    const colRef = collection(db, 'users', cleanUid, 'incomingWishes');
    const docPayload = {
      senderName,
      milestoneTitle,
      optionalMessage: optionalMessage || '',
      dayThemeKey,
      celebrationId,
      createdAt: new Date().toISOString(),
      read: false,
      spoken: false,
    };
    const docRef = await addDoc(colRef, docPayload);
    return { ok: true, wishId: docRef.id };
  } catch (err) {
    const fbErr = err as { code?: string; message?: string };
    const errCode = fbErr?.code || 'unknown';
    const errMessage = fbErr?.message || (err instanceof Error ? err.message : 'Unable to send your wishes right now.');
    console.error('[MAHA /congrats] Firestore incomingWishes create failed:', {
      code: errCode,
      message: errMessage,
      uid: cleanUid,
    });
    if (errCode.includes('permission-denied') || errMessage.toLowerCase().includes('permission')) {
      return {
        ok: false,
        error: `Could not deliver your wishes (${errCode}). Please publish the updated firestore.rules in Firebase Console and tap "Send Congratulations" to retry.`,
      };
    }
    return {
      ok: false,
      error: `Could not deliver your wishes (${errCode}): ${errMessage}. Please tap "Send Congratulations" to try again.`,
    };
  }
}

/**
 * Real-time listener for unread family congratulations (`users/{uid}/incomingWishes` where `read == false`).
 */
export function subscribeUnreadIncomingWishes(
  uid: string,
  onWishes: (wishes: IncomingWish[]) => void
): Unsubscribe | null {
  const db = getFirebaseDb();
  if (!db || !uid || uid.startsWith('demo-') || uid.startsWith('u_')) return null;
  try {
    const q = query(
      collection(db, 'users', uid, 'incomingWishes'),
      where('read', '==', false)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: IncomingWish[] = snap.docs.map((d) => {
          const data = d.data() as Partial<IncomingWish>;
          return {
            id: d.id,
            senderName: String(data.senderName || 'Family'),
            optionalMessage: typeof data.optionalMessage === 'string' ? data.optionalMessage : '',
            milestoneTitle: String(data.milestoneTitle || 'Shakti Milestone'),
            dayThemeKey: String(data.dayThemeKey || 'friday'),
            celebrationId: typeof data.celebrationId === 'string' ? data.celebrationId : '',
            createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
            read: Boolean(data.read),
            spoken: Boolean(data.spoken),
          };
        });
        if (list.length > 0) {
          onWishes(list);
        }
      },
      () => {
        // Silently ignore permission errors if rules haven't been published yet
      }
    );
  } catch {
    return null;
  }
}

export async function markIncomingWishHandled(uid: string, wishId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !uid || !wishId || uid.startsWith('demo-') || uid.startsWith('u_')) return;
  try {
    await updateDoc(doc(db, 'users', uid, 'incomingWishes', wishId), {
      read: true,
      spoken: true,
      handledAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking update
  }
}

export function subscribeUserFirestore(
  uid: string,
  onUpdate: (data: MahaUserData) => void
): Unsubscribe | null {
  const db = getFirebaseDb();
  if (!db) return null;
  try {
    return onSnapshot(
      doc(db, 'users', uid, 'appState', 'main'),
      (snap) => {
        if (snap.exists()) {
          const payload = snap.data()?.data as MahaUserData | undefined;
          if (payload) onUpdate(payload);
        }
      },
      () => {
        // Silently ignore permission errors if rules haven't been published yet; local cache stays active
      }
    );
  } catch {
    return null;
  }
}

export type PushNotificationMode = 'inactive' | 'fcm' | 'browser-fallback';

/**
 * Displays a native browser notification via ServiceWorkerRegistration.showNotification
 * when available, gracefully falling back to `new Notification(...)`.
 */
export async function showNativeBrowserNotification(
  title: string,
  body: string,
  icon = '/pwa-192x192.png',
  swReg?: ServiceWorkerRegistration
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if (swReg && typeof swReg.showNotification === 'function') {
      await swReg.showNotification(title, {
        body,
        icon,
        badge: '/pwa-192x192.png',
      });
      return true;
    }
  } catch (err) {
    console.warn('[MAHA Notifications] registration.showNotification fallback to new Notification:', err);
  }

  try {
    new Notification(title, { body, icon });
    return true;
  } catch (err) {
    console.warn('[MAHA Notifications] Direct Browser Notification unavailable:', err);
    return false;
  }
}

/**
 * Firebase Cloud Messaging (FCM) Web Push Registration with graceful Browser Notification API fallback.
 * 1. Requests Notification.requestPermission() and immediately fires a confirmation notification.
 * 2. Registers `/firebase-messaging-sw.js` and requests an FCM token using VITE_FIREBASE_VAPID_KEY.
 * 3. If SW registration, VAPID key, or `getToken()` fails, falls back cleanly to Browser Notification API
 *    without crashing or blocking in-app reminders, water alerts, or live `/congrats` wishes.
 */
export async function registerFcmPushToken(
  uid: string,
  confirmNotice?: { title: string; body: string; icon?: string }
): Promise<
  | {
      ok: true;
      mode: 'fcm' | 'browser-fallback';
      token: string | null;
      message: string;
    }
  | { ok: false; error: string }
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, error: 'This browser does not support native browser notifications.' };
  }

  let permission: NotificationPermission;
  try {
    permission = await Notification.requestPermission();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to request notification permission.';
    return { ok: false, error: msg };
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      error: 'Notification permission was not granted. Please allow notifications in your browser settings.',
    };
  }

  const confirmTitle = confirmNotice?.title || 'MAHA Notifications Enabled';
  const confirmBody =
    confirmNotice?.body || 'You will now receive day-themed deity reminders, water alerts, and family wishes.';
  const confirmIcon = confirmNotice?.icon || '/pwa-192x192.png';

  let swReg: ServiceWorkerRegistration | undefined;

  if ('serviceWorker' in navigator) {
    try {
      swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    } catch (err) {
      console.warn('[MAHA Notifications] Service worker registration failed, using Browser Notification fallback:', err);
    }
  }

  // Immediately show a confirmation notification so the user knows alerts work right away
  await showNativeBrowserNotification(confirmTitle, confirmBody, confirmIcon, swReg);

  // Attempt FCM token registration; gracefully fall back to Browser Notification API on any failure
  try {
    const supported = await isSupported().catch(() => false);
    const app = getFirebaseApp();
    if (!supported || !app || !FIREBASE_VAPID_KEY || !swReg) {
      return {
        ok: true,
        mode: 'browser-fallback',
        token: null,
        message:
          'Browser Notification Fallback is active — native reminders, water alerts, and live /congrats wishes will fire while MAHA is open.',
      };
    }

    const messaging: Messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: swReg,
    });

    if (!token) {
      return {
        ok: true,
        mode: 'browser-fallback',
        token: null,
        message:
          'Browser Notification Fallback is active — FCM token was unavailable, so native browser alerts will fire while MAHA is open.',
      };
    }

    const db = getFirebaseDb();
    if (db && uid && !uid.startsWith('demo-') && !uid.startsWith('u_')) {
      await setDoc(
        doc(db, 'users', uid, 'fcmTokens', token),
        {
          token,
          platform: navigator.userAgent.slice(0, 120),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => {});
    }

    return {
      ok: true,
      mode: 'fcm',
      token,
      message:
        'FCM Push is active — background and in-app deity reminders are enabled for this device.',
    };
  } catch (err) {
    console.warn('[MAHA Notifications] FCM getToken failed, falling back to Browser Notification API:', err);
    return {
      ok: true,
      mode: 'browser-fallback',
      token: null,
      message:
        'Browser Notification Fallback is active — native reminders, water alerts, and live /congrats wishes will fire while MAHA is open.',
    };
  }
}

export async function listenForegroundFcm(
  onPayload: (title: string, body: string) => void
): Promise<() => void> {
  try {
    const supported = await isSupported();
    const app = getFirebaseApp();
    if (!supported || !app) return () => {};
    const messaging = getMessaging(app);
    return onMessage(messaging, (payload) => {
      const title = payload.notification?.title || 'MAHA Reminder';
      const body = payload.notification?.body || '';
      if (body) onPayload(title, body);
    });
  } catch {
    return () => {};
  }
}

/**
 * Client-side image compression to Base64 data URL (Spark Plan — NO Firebase Storage).
 */
export async function compressImageToBase64(
  file: File,
  maxDimension = 380,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function cleanAuthError(msg: string): string {
  const lower = msg.toLowerCase();
  if (lower.includes('invalid-credential') || lower.includes('wrong-password')) {
    return 'Incorrect email or password. Please double-check and try again.';
  }
  if (lower.includes('email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('weak-password')) {
    return 'Please choose a password with at least 6 characters.';
  }
  if (lower.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (lower.includes('invalid-verification-code')) {
    return 'Incorrect 6-digit OTP code. Please check the SMS and try again.';
  }
  if (lower.includes('code-expired')) {
    return 'This OTP has expired. Please tap Resend OTP for a fresh code.';
  }
  if (lower.includes('too-many-requests')) {
    return 'Too many OTP attempts right now. Please wait a couple of minutes and try again.';
  }
  if (lower.includes('billing-not-enabled')) {
    return 'Firebase Phone SMS requires billing or test phone numbers in Firebase Console. You can use Google Sign-In, Email/Password, or test numbers configured in Firebase Auth.';
  }
  if (lower.includes('unauthorized-domain')) {
    return 'This preview domain is not yet authorized in Firebase Auth. Use Email/Password or Demo Account here, and add your deployed Vercel domain in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  return msg.replace('Firebase: ', '');
}
