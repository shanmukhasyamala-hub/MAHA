import type { MahaUserData } from '../types/maha';
import { createSeedUserData } from '../data/seedData';

export interface LocalAccountRecord {
  uid: string;
  email: string;
  name: string;
  nickname: string;
  passwordHash: string;
  createdAt: string;
}

const ACCOUNTS_KEY = 'maha_accounts_v1';
const SESSION_KEY = 'maha_active_uid_v1';
const USER_DATA_PREFIX = 'maha_user_data_v1_';
const GEMINI_KEY_PREFIX = 'maha_byok_gemini_key_v1_';

function simpleHash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

export function isFirebaseEnvConfigured(): boolean {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  return Boolean(
    env.VITE_FIREBASE_API_KEY &&
      env.VITE_FIREBASE_AUTH_DOMAIN &&
      env.VITE_FIREBASE_PROJECT_ID &&
      env.VITE_FIREBASE_APP_ID
  );
}

export function getFirebaseEnvStatus(): {
  configured: boolean;
  missingKeys: string[];
} {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const required = [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
  ];
  const missingKeys = required.filter((k) => !env[k]);
  return {
    configured: missingKeys.length === 0,
    missingKeys,
  };
}

export function loadAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: LocalAccountRecord[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getActiveSessionUid(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setActiveSessionUid(uid: string | null): void {
  if (uid) {
    localStorage.setItem(SESSION_KEY, uid);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function loadUserData(uid: string): MahaUserData | null {
  try {
    const raw = localStorage.getItem(`${USER_DATA_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as MahaUserData;
  } catch {
    return null;
  }
}

export function saveUserData(uid: string, data: MahaUserData): void {
  try {
    localStorage.setItem(`${USER_DATA_PREFIX}${uid}`, JSON.stringify(data));
  } catch {
    // Handle quota exceeded gracefully without crashing UI
  }
}

export function deleteUserAccountAndData(uid: string): void {
  localStorage.removeItem(`${USER_DATA_PREFIX}${uid}`);
  localStorage.removeItem(`${GEMINI_KEY_PREFIX}${uid}`);
  const accounts = loadAccounts().filter((a) => a.uid !== uid);
  saveAccounts(accounts);
  if (getActiveSessionUid() === uid) {
    setActiveSessionUid(null);
  }
}

export function registerLocalAccount(params: {
  name: string;
  nickname: string;
  email: string;
  password: string;
}): { ok: true; uid: string; data: MahaUserData } | { ok: false; error: string } {
  const email = params.email.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (params.password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === email)) {
    return { ok: false, error: 'An account with this email already exists. Please sign in.' };
  }

  const uid = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const record: LocalAccountRecord = {
    uid,
    email,
    name: params.name.trim() || 'Maha User',
    nickname: params.nickname.trim() || params.name.trim().split(' ')[0] || 'Maha',
    passwordHash: simpleHash(params.password),
    createdAt: new Date().toISOString(),
  };
  saveAccounts([...accounts, record]);

  const initialData = createSeedUserData({
    uid,
    name: record.name,
    nickname: record.nickname,
    email: record.email,
    onboardingComplete: false,
  });
  saveUserData(uid, initialData);
  setActiveSessionUid(uid);
  return { ok: true, uid, data: initialData };
}

export function loginLocalAccount(
  emailInput: string,
  password: string
): { ok: true; uid: string; data: MahaUserData } | { ok: false; error: string } {
  const email = emailInput.trim().toLowerCase();
  const accounts = loadAccounts();
  const match = accounts.find((a) => a.email === email);
  if (!match) {
    return { ok: false, error: 'No account found with this email. You can create a new account or try Demo Access.' };
  }
  if (match.passwordHash !== simpleHash(password)) {
    return { ok: false, error: 'Incorrect password. Please try again or use Forgot Password.' };
  }
  const data =
    loadUserData(match.uid) ??
    createSeedUserData({
      uid: match.uid,
      name: match.name,
      nickname: match.nickname,
      email: match.email,
      onboardingComplete: true,
    });
  saveUserData(match.uid, data);
  setActiveSessionUid(match.uid);
  return { ok: true, uid: match.uid, data };
}

export function resetLocalPassword(
  emailInput: string,
  newPassword: string
): { ok: true } | { ok: false; error: string } {
  const email = emailInput.trim().toLowerCase();
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  const accounts = loadAccounts();
  const idx = accounts.findIndex((a) => a.email === email);
  if (idx === -1) {
    return { ok: false, error: 'We could not find an account registered with that email.' };
  }
  accounts[idx] = { ...accounts[idx], passwordHash: simpleHash(newPassword) };
  saveAccounts(accounts);
  return { ok: true };
}

export function loginOrCreateDemoAccount(): { uid: string; data: MahaUserData } {
  const demoUid = 'demo-maha-user';
  let data = loadUserData(demoUid);
  if (!data) {
    data = createSeedUserData({
      uid: demoUid,
      name: 'Maha Lakshmi',
      nickname: 'Maha',
      email: 'maha@familyhome.in',
      onboardingComplete: true,
    });
    saveUserData(demoUid, data);
  }
  setActiveSessionUid(demoUid);
  return { uid: demoUid, data };
}

// Strict per-user BYOK Gemini key storage — isolated from exported/shared data
export function loadUserGeminiKey(uid: string): string {
  try {
    return localStorage.getItem(`${GEMINI_KEY_PREFIX}${uid}`) || '';
  } catch {
    return '';
  }
}

export function saveUserGeminiKey(uid: string, key: string): void {
  const clean = key.trim();
  if (!clean) {
    localStorage.removeItem(`${GEMINI_KEY_PREFIX}${uid}`);
  } else {
    localStorage.setItem(`${GEMINI_KEY_PREFIX}${uid}`, clean);
  }
}

export function removeUserGeminiKey(uid: string): void {
  localStorage.removeItem(`${GEMINI_KEY_PREFIX}${uid}`);
}
