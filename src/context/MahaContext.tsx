import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ConfirmationResult } from 'firebase/auth';
import type {
  AppNotification,
  CalendarEvent,
  CelebrationContact,
  CelebrationModalPayload,
  ChatMessage,
  DevotionalJournalEntry,
  DiaryEntry,
  DoctorAppointment,
  EmergencyContact,
  ExpenseItem,
  FamilyMember,
  FitnessLog,
  FoodLog,
  HairLog,
  HealthReport,
  HomeBill,
  HomeMaintenanceItem,
  MahaUserData,
  Medicine,
  ModuleId,
  NotificationCategory,
  PendingAIAction,
  PoojaPlan,
  RecipeItem,
  SankalpItem,
  SavedVideo,
  SavingsGoal,
  ShaktiActionType,
  ShaktiBadgeId,
  ShoppingItem,
  SkinLog,
  TaskItem,
  TempleVisit,
  UserPreferences,
  UserProfile,
  VaultDocument,
} from '../types/maha';
import { applyThemeToDocument, resolveActiveDeityTheme, type DeityTheme } from '../utils/deityThemes';
import { computeMedicineAlerts, getTodayISO } from '../utils/healthLogic';
import { getUIStrings, type UIStrings } from '../utils/i18n';
import {
  formatDayThemedNotificationTitle,
  formatPersonalizedNotification,
  getProfileDisplayName,
  getSpeechLocaleForNotification,
} from '../utils/notificationEngine';
import {
  ALL_SHAKTI_BADGE_IDS,
  awardShaktiPoints,
  createDefaultAchievements,
  validateEmergencyContacts,
} from '../utils/shaktiEngine';
import {
  deleteUserAccountAndData,
  getActiveSessionUid,
  loadUserData,
  loadUserGeminiKey,
  loginLocalAccount,
  loginOrCreateDemoAccount,
  registerLocalAccount,
  removeUserGeminiKey,
  saveUserData,
  saveUserGeminiKey,
  setActiveSessionUid,
} from '../utils/storageEngine';
import { createSeedUserData } from '../data/seedData';
import {
  clearPhoneRecaptcha,
  firebaseCheckGoogleRedirectResult,
  firebaseSendPasswordReset,
  firebaseSendPhoneOtp,
  firebaseSignInEmail,
  firebaseSignInGoogle,
  firebaseSignOutUser,
  firebaseSignUpEmail,
  firebaseVerifyPhoneOtp,
  listenForegroundFcm,
  loadUserDataFromFirestore,
  markIncomingWishHandled,
  registerFcmPushToken,
  saveUserDataToFirestore,
  showNativeBrowserNotification,
  subscribeFirebaseAuth,
  subscribeUnreadIncomingWishes,
  syncAchievementsToFirestore,
  syncCelebrationContactsToFirestore,
  syncEmergencyContactsToFirestore,
  type PushNotificationMode,
} from '../services/firebaseClient';
import {
  buildEmailThemePayload,
  formatIncomingWishNotification,
  formatSpokenWishText,
  resolveDayThemeKey,
  sendAutomaticCelebrationEmails,
} from '../utils/celebrationEmail';
import type { IncomingWish } from '../types/maha';

export interface ToastNotice {
  id: string;
  title: string;
  message: string;
  tone?: 'accent' | 'success' | 'warning';
  avatarUrl?: string;
  spokenText?: string;
}

interface MahaContextValue {
  isAuthenticated: boolean;
  userData: MahaUserData | null;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  activeDeityTheme: DeityTheme;
  ui: UIStrings;
  geminiKey: string;
  saveGeminiKey: (key: string) => void;
  removeGeminiKey: () => void;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (
    title: string,
    message: string,
    tone?: ToastNotice['tone'],
    avatarUrl?: string,
    spokenText?: string,
    durationMs?: number
  ) => void;
  speakTextAloud: (text: string, langOverride?: UserProfile['notificationLanguage']) => void;
  // Auth (Firebase Auth + Local Demo Fallback)
  isCloudUser: boolean;
  signInDemo: () => void;
  signInEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerEmail: (params: { name: string; nickname: string; email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  signInGoogle: () => Promise<{ ok: boolean; error?: string }>;
  sendPhoneOtp: (phoneE164: string, containerId?: string) => Promise<{ ok: boolean; error?: string }>;
  verifyPhoneOtp: (otpCode: string) => Promise<{ ok: boolean; error?: string }>;
  clearPhoneOtpSession: () => void;
  resetPassword: (email: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  signOut: () => void;
  deleteAccount: () => void;
  // Emergency Contacts (1 Compulsory + Up to 4 Optional), Cheer Squad & Shakti Points
  saveEmergencyContacts: (contacts: EmergencyContact[]) => { ok: boolean; error?: string };
  addCelebrationContact: (contact: Omit<CelebrationContact, 'id'>) => void;
  updateCelebrationContact: (id: string, patch: Partial<CelebrationContact>) => void;
  deleteCelebrationContact: (id: string) => void;
  toggleShareableBadge: (badgeId: ShaktiBadgeId) => void;
  activeCelebration: CelebrationModalPayload | null;
  openCelebration: (payload: CelebrationModalPayload) => void;
  dismissCelebration: () => void;
  // FCM Push & Daily Pooja
  fcmToken: string | null;
  notificationMode: PushNotificationMode;
  enableWebPush: () => Promise<{ ok: boolean; mode?: PushNotificationMode; message: string }>;
  toggleDailyPoojaItem: (itemId: string) => void;
  // Profile & Preferences
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  saveProfileAndLocale: (
    profilePatch: Partial<UserProfile>,
    preferencesPatch?: Partial<UserPreferences>
  ) => Promise<void>;
  // Interconnected Actions
  logWaterGlass: (delta: number) => void;
  addMedicine: (med: Omit<Medicine, 'id' | 'createdAt'>) => void;
  updateMedicine: (id: string, patch: Partial<Medicine>) => void;
  deleteMedicine: (id: string) => void;
  markMedicineDose: (medicineId: string, slot: 'morning' | 'afternoon' | 'night', status: 'taken' | 'skipped') => void;
  addAppointment: (appt: Omit<DoctorAppointment, 'id' | 'createdAt'>) => void;
  updateAppointment: (id: string, patch: Partial<DoctorAppointment>) => void;
  deleteAppointment: (id: string) => void;
  addHealthReport: (report: Omit<HealthReport, 'id' | 'createdAt'>) => void;
  updateHealthReport: (id: string, patch: Partial<HealthReport>) => void;
  deleteHealthReport: (id: string) => void;
  addSkinLog: (log: Omit<SkinLog, 'id'>) => void;
  addHairLog: (log: Omit<HairLog, 'id'>) => void;
  addFoodLog: (log: Omit<FoodLog, 'id' | 'createdAt'>) => void;
  deleteFoodLog: (id: string) => void;
  addRecipeToShopping: (recipe: RecipeItem) => number;
  addFitnessLog: (log: Omit<FitnessLog, 'id'>) => void;
  addTask: (task: Omit<TaskItem, 'id' | 'createdAt'>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addHomeBill: (bill: Omit<HomeBill, 'id'>) => void;
  toggleBillPaid: (id: string) => void;
  addHomeMaintenance: (item: Omit<HomeMaintenanceItem, 'id'>) => void;
  deleteHomeMaintenance: (id: string) => void;
  addShoppingItem: (item: Omit<ShoppingItem, 'id' | 'createdAt'>) => void;
  toggleShoppingItem: (id: string) => void;
  deleteShoppingItem: (id: string) => void;
  addExpense: (exp: Omit<ExpenseItem, 'id'>) => void;
  deleteExpense: (id: string) => void;
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (id: string, savedAmount: number) => void;
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id'>) => void;
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteCalendarEvent: (id: string) => void;
  addSankalp: (sankalp: Omit<SankalpItem, 'id' | 'createdAt'>) => void;
  toggleSankalpStatus: (id: string) => void;
  deleteSankalp: (id: string) => void;
  addTempleVisit: (visit: Omit<TempleVisit, 'id'>) => void;
  toggleTempleChecklistItem: (visitId: string, itemId: string) => void;
  addPoojaPlan: (plan: Omit<PoojaPlan, 'id'>) => void;
  togglePoojaItem: (planId: string, itemId: string) => void;
  pushPoojaItemsToShopping: (plan: PoojaPlan) => number;
  addDevotionalJournal: (entry: Omit<DevotionalJournalEntry, 'id'>) => void;
  addSavedVideo: (video: Omit<SavedVideo, 'id' | 'savedAt'>) => void;
  deleteSavedVideo: (id: string) => void;
  addFamilyMember: (member: Omit<FamilyMember, 'id'>) => void;
  updateFamilyMember: (id: string, patch: Partial<FamilyMember>) => void;
  deleteFamilyMember: (id: string) => void;
  addDiaryEntry: (entry: Omit<DiaryEntry, 'id' | 'createdAt'>) => void;
  toggleDiaryFavorite: (id: string) => void;
  deleteDiaryEntry: (id: string) => void;
  addDocument: (doc: Omit<VaultDocument, 'id'>) => void;
  deleteDocument: (id: string) => void;
  // Notifications
  triggerPersonalizedNotification: (
    category: NotificationCategory,
    title: string,
    params?: Record<string, string | number>,
    speakOverride?: boolean
  ) => string;
  markNotificationRead: (id: string) => void;
  markNotificationCompleted: (id: string) => void;
  snoozeNotification: (id: string, minutes?: number) => void;
  markAllNotificationsRead: () => void;
  // AI Chat
  appendChatMessage: (msg: ChatMessage) => void;
  updateChatActionStatus: (msgId: string, actionId: string, status: PendingAIAction['status']) => void;
  executeConfirmedAIAction: (action: PendingAIAction) => { ok: boolean; summary: string };
  clearChatHistory: () => void;
  exportAllUserDataJSON: () => string;
}

const MahaContext = createContext<MahaContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeUserData(raw: MahaUserData): MahaUserData {
  let emergencyContacts = Array.isArray(raw.emergencyContacts) ? raw.emergencyContacts : [];
  if (emergencyContacts.length === 0 && raw.profile?.emergencyContactPhone?.trim()) {
    emergencyContacts = [
      {
        id: 'em_migrated_1',
        priority: 1,
        name: raw.profile.emergencyContactName?.trim() || 'Primary Contact',
        relation: 'Family',
        phone: raw.profile.emergencyContactPhone.trim(),
      },
    ];
  }
  const celebrationContacts = Array.isArray(raw.celebrationContacts) ? raw.celebrationContacts : [];
  const rawAch = raw.achievements;
  const achievements = rawAch
    ? {
        ...createDefaultAchievements(),
        ...rawAch,
        streaks: {
          ...createDefaultAchievements().streaks,
          ...(rawAch.streaks ?? {}),
        },
        unlockedBadges: { ...(rawAch.unlockedBadges ?? {}) },
        reachedMilestones: Array.isArray(rawAch.reachedMilestones) ? rawAch.reachedMilestones : [],
        shareableBadges: Array.isArray(rawAch.shareableBadges)
          ? rawAch.shareableBadges
          : [...ALL_SHAKTI_BADGE_IDS],
      }
    : createDefaultAchievements();

  const normalizedProfile: UserProfile = {
    ...raw.profile,
    preferences: {
      ...raw.profile.preferences,
      voiceNotifications:
        typeof raw.profile?.preferences?.voiceNotifications === 'boolean'
          ? raw.profile.preferences.voiceNotifications
          : true,
    },
  };

  return {
    ...raw,
    profile: normalizedProfile,
    emergencyContacts,
    celebrationContacts,
    achievements,
  };
}

export const MahaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userData, setUserData] = useState<MahaUserData | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const demo = loginOrCreateDemoAccount();
      return normalizeUserData(demo.data);
    }
    const activeUid = getActiveSessionUid();
    if (activeUid) {
      const stored = loadUserData(activeUid);
      if (stored) return normalizeUserData(stored);
    }
    return null;
  });

  const [activeModule, setActiveModule] = useState<ModuleId>('home');
  const [globalSearch, setGlobalSearch] = useState('');
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    const uid = getActiveSessionUid();
    return uid ? loadUserGeminiKey(uid) : '';
  });
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [notificationMode, setNotificationMode] = useState<PushNotificationMode>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      return 'browser-fallback';
    }
    return 'inactive';
  });
  const [isCloudUser, setIsCloudUser] = useState<boolean>(false);
  const [activeCelebration, setActiveCelebration] = useState<CelebrationModalPayload | null>(null);
  const phoneConfirmationRef = useRef<ConfirmationResult | null>(null);
  const handledWishIdsRef = useRef<Set<string>>(new Set());
  const voicePrefsRef = useRef<{
    enabled: boolean;
    lang: UserProfile['notificationLanguage'];
    rate: number;
  }>({
    enabled: userData?.profile.preferences.voiceNotifications ?? true,
    lang: userData?.profile.notificationLanguage ?? 'te-rom',
    rate: userData?.profile.preferences.voiceRate ?? 1.0,
  });

  useEffect(() => {
    voicePrefsRef.current = {
      enabled: userData?.profile.preferences.voiceNotifications ?? true,
      lang: userData?.profile.notificationLanguage ?? 'te-rom',
      rate: userData?.profile.preferences.voiceRate ?? 1.0,
    };
  }, [
    userData?.profile.notificationLanguage,
    userData?.profile.preferences.voiceNotifications,
    userData?.profile.preferences.voiceRate,
  ]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      message: string,
      tone: ToastNotice['tone'] = 'accent',
      avatarUrl?: string,
      spokenText?: string,
      durationMs = 5800
    ) => {
      const id = makeId('toast');
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, title, message, tone, avatarUrl, spokenText: spokenText || `${title}. ${message}` },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
    },
    []
  );

  // Restore Firebase Auth persistent session (Email, Google popup/redirect, Phone OTP)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return;

    // Resolve pending mobile Google Sign-In redirect if returning from Google
    firebaseCheckGoogleRedirectResult().catch(() => null);

    const unsub = subscribeFirebaseAuth(async (fbUser) => {
      if (!fbUser) return;
      setIsCloudUser(true);
      setActiveSessionUid(fbUser.uid);
      const localCached = loadUserData(fbUser.uid);
      const remote = await loadUserDataFromFirestore(fbUser.uid);
      const isNewUser = !remote && !localCached;
      const defaultName =
        fbUser.displayName ||
        fbUser.email?.split('@')[0] ||
        'Amma';
      const resolved = normalizeUserData(
        remote ||
          localCached ||
          createSeedUserData({
            uid: fbUser.uid,
            name: defaultName,
            nickname: defaultName.split(' ')[0],
            email: fbUser.email || fbUser.phoneNumber || '',
            onboardingComplete: !isNewUser,
          })
      );
      if (isNewUser) {
        // Brand-new users should set up their own Contact 1 during onboarding
        resolved.emergencyContacts = [];
        resolved.profile.emergencyContactName = '';
        resolved.profile.emergencyContactPhone = '';
      }
      saveUserData(fbUser.uid, resolved);
      setUserData(resolved);
      setGeminiKey(loadUserGeminiKey(fbUser.uid));
    });
    return () => unsub();
  }, []);

  // Helper to speak text with best available Telugu / Indian English voice
  const speakWishAloud = useCallback(
    (text: string, lang: UserProfile['notificationLanguage'], rate = 1.0) => {
      const cleaned = (text || '').trim();
      if (!cleaned || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(cleaned);
        const targetLocale = getSpeechLocaleForNotification(lang);
        utt.lang = targetLocale;
        utt.rate = rate;
        const voices = window.speechSynthesis.getVoices?.() ?? [];
        const preferredVoice =
          voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
          voices.find((v) =>
            lang === 'te'
              ? v.lang.toLowerCase().startsWith('te')
              : v.lang.toLowerCase().startsWith('en-in')
          ) ||
          voices.find((v) => v.lang.toLowerCase().includes('in'));
        if (preferredVoice) {
          utt.voice = preferredVoice;
        }
        window.speechSynthesis.speak(utt);
      } catch {
        // Ignore speech synthesis errors in unsupported or autoplay-blocked browsers
      }
    },
    []
  );

  const speakTextAloud = useCallback(
    (text: string, langOverride?: UserProfile['notificationLanguage']) => {
      const { lang, rate } = voicePrefsRef.current;
      speakWishAloud(text, langOverride ?? lang, rate);
    },
    [speakWishAloud]
  );

  // Listen for foreground FCM push notifications (toast + optional spoken read-aloud)
  useEffect(() => {
    let cleanup = () => {};
    listenForegroundFcm((title, body) => {
      const spoken = body ? `${title}: ${body}` : title;
      pushToast(title, body, 'accent', undefined, spoken, 8500);
      if (voicePrefsRef.current.enabled) {
        speakWishAloud(spoken, voicePrefsRef.current.lang, voicePrefsRef.current.rate);
      }
    }).then((unsub) => {
      cleanup = unsub;
    });
    return () => cleanup();
  }, [pushToast, speakWishAloud]);

  // Persist userData locally + debounced Firestore sync for Firebase-authenticated accounts
  useEffect(() => {
    if (!userData) return;
    saveUserData(userData.profile.uid, userData);
    if (!isCloudUser) return;
    const uid = userData.profile.uid;
    const timer = window.setTimeout(() => {
      saveUserDataToFirestore(uid, userData).catch(() => {});
    }, 900);
    return () => window.clearTimeout(timer);
  }, [userData, isCloudUser]);

  // Compute active 7-day deity theme
  const activeDeityTheme = useMemo(() => {
    if (!userData) {
      return resolveActiveDeityTheme(true, 5);
    }
    return resolveActiveDeityTheme(
      userData.profile.preferences.autoDeityTheme,
      userData.profile.preferences.manualDeityDay
    );
  }, [userData]);

  // Apply theme, dark mode, font scale, contrast, reduced motion to <html>
  useEffect(() => {
    const prefs = userData?.profile.preferences;
    const darkMode = prefs?.darkMode ?? false;
    applyThemeToDocument(activeDeityTheme, darkMode);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-font-size', prefs?.fontSize ?? 'medium');
      document.documentElement.setAttribute('data-high-contrast', String(prefs?.highContrast ?? false));
      document.documentElement.setAttribute('data-reduced-motion', String(prefs?.reducedMotion ?? false));
    }
  }, [activeDeityTheme, userData]);

  const ui = useMemo(
    () => getUIStrings(userData?.profile.preferredLanguage ?? 'en'),
    [userData?.profile.preferredLanguage]
  );

  const mutate = useCallback((updater: (prev: MahaUserData) => MahaUserData) => {
    setUserData((prev) => (prev ? updater(prev) : prev));
  }, []);

  // Real-time Firestore listener for two-way family congratulations (`users/{uid}/incomingWishes`)
  useEffect(() => {
    const uid = userData?.profile.uid;
    if (!uid || !isCloudUser) return;

    const handleIncomingWishes = (wishes: IncomingWish[]) => {
      const profile = userData.profile;
      const lang = profile.notificationLanguage || 'te-rom';
      const voiceEnabled = profile.preferences.voiceNotifications ?? true;
      const voiceRate = profile.preferences.voiceRate ?? 1.0;

      for (const wish of wishes) {
        if (handledWishIdsRef.current.has(wish.id)) continue;
        handledWishIdsRef.current.add(wish.id);

        const formatted = formatIncomingWishNotification({
          senderName: wish.senderName,
          optionalMessage: wish.optionalMessage,
          language: lang,
        });
        const spokenText = formatSpokenWishText({
          senderName: wish.senderName,
          optionalMessage: wish.optionalMessage,
          milestoneTitle: wish.milestoneTitle,
          language: lang,
        });
        const heading = `${activeDeityTheme.notificationTitle} · Family Wishes`;

        pushToast(heading, formatted, 'success', activeDeityTheme.avatarArtwork, spokenText, 8500);

        if (voiceEnabled) {
          speakWishAloud(spokenText, lang, voiceRate);
        }

        void showNativeBrowserNotification(
          heading,
          formatted,
          activeDeityTheme.avatarArtwork || '/pwa-192x192.png'
        );

        markIncomingWishHandled(uid, wish.id).catch(() => {});
      }
    };

    const unsub = subscribeUnreadIncomingWishes(uid, handleIncomingWishes);
    return () => {
      if (unsub) unsub();
    };
  }, [
    activeDeityTheme.avatarArtwork,
    activeDeityTheme.notificationTitle,
    isCloudUser,
    pushToast,
    speakWishAloud,
    userData?.profile,
  ]);

  // Helper to apply Shakti Points cleanly, trigger Celebration Modal & auto-send Resend milestone emails
  const applyShaktiReward = useCallback(
    (
      prev: MahaUserData,
      action: ShaktiActionType,
      label: string,
      todayISO: string
    ): MahaUserData => {
      const res = awardShaktiPoints(prev, action, label, todayISO);
      const uid = prev.profile.uid;
      const isCloud = isCloudUser;
      const contacts = prev.celebrationContacts ?? [];
      const memberName = getProfileDisplayName(prev.profile);
      const notificationLanguage = prev.profile.notificationLanguage || 'te-rom';
      const dayThemeKey = resolveDayThemeKey(activeDeityTheme.dayIndex);
      const emailTheme = buildEmailThemePayload(activeDeityTheme, prev.profile.preferences.darkMode);
      const replyTo = prev.profile.email?.trim() || undefined;

      queueMicrotask(() => {
        if (isCloud) {
          syncAchievementsToFirestore(uid, res.nextAchievements).catch(() => {});
        }
        if (res.newlyUnlockedBadges.length > 0) {
          const badge = res.newlyUnlockedBadges[0];
          const badgeTitle = `${badge.name} Badge`;
          setActiveCelebration({
            kind: 'badge',
            title: `${badge.name} Unlocked!`,
            subtitle: badge.description,
            pointsEarned: res.pointsAwarded,
            totalPoints: res.nextAchievements.totalPoints,
            badgeId: badge.id,
            badgeName: badge.name,
            badgeSymbol: badge.symbol,
          });
          const canShareBadge = res.nextAchievements.shareableBadges.includes(badge.id);
          if (canShareBadge && contacts.length > 0) {
            sendAutomaticCelebrationEmails({
              userId: uid,
              contacts,
              memberName,
              milestoneTitle: badgeTitle,
              points: res.nextAchievements.totalPoints,
              dayThemeKey,
              notificationLanguage,
              cheerDocId: makeId('cheer_badge'),
              replyTo,
              theme: emailTheme,
            })
              .then((emailRes) => {
                if (emailRes.sentCount > 0) {
                  const partial =
                    emailRes.failed.length > 0 ? ` (${emailRes.failed.length} could not be delivered)` : '';
                  pushToast(
                    'Family Cheer Squad Notified ✉️',
                    `Sent theme-matched celebration email to ${emailRes.sentCount} of ${emailRes.total} loved one${emailRes.total > 1 ? 's' : ''}${partial}.`,
                    'success',
                    activeDeityTheme.avatarArtwork
                  );
                }
              })
              .catch(() => {});
          }
        } else if (res.newlyReachedMilestone !== null) {
          const milestoneTitle = `${res.newlyReachedMilestone} Shakti Points Milestone`;
          setActiveCelebration({
            kind: 'milestone',
            title: `${res.newlyReachedMilestone} Shakti Points Milestone!`,
            subtitle: `Wonderful consistency! You have reached ${res.newlyReachedMilestone} Shakti Points.`,
            pointsEarned: res.pointsAwarded,
            totalPoints: res.nextAchievements.totalPoints,
            milestonePoints: res.newlyReachedMilestone,
          });
          if (contacts.length > 0) {
            sendAutomaticCelebrationEmails({
              userId: uid,
              contacts,
              memberName,
              milestoneTitle,
              points: res.nextAchievements.totalPoints,
              dayThemeKey,
              notificationLanguage,
              cheerDocId: makeId('cheer_ms'),
              replyTo,
              theme: emailTheme,
            })
              .then((emailRes) => {
                if (emailRes.sentCount > 0) {
                  const partial =
                    emailRes.failed.length > 0 ? ` (${emailRes.failed.length} could not be delivered)` : '';
                  pushToast(
                    'Family Cheer Squad Notified ✉️',
                    `Sent theme-matched milestone email to ${emailRes.sentCount} of ${emailRes.total} loved one${emailRes.total > 1 ? 's' : ''}${partial}.`,
                    'success',
                    activeDeityTheme.avatarArtwork
                  );
                }
              })
              .catch(() => {});
          }
        } else {
          pushToast(
            `+${res.pointsAwarded} Shakti Points ✦`,
            `${label} · Total: ${res.nextAchievements.totalPoints} Shakti`,
            'success',
            activeDeityTheme.avatarArtwork
          );
        }
      });

      return {
        ...prev,
        achievements: res.nextAchievements,
      };
    },
    [activeDeityTheme, isCloudUser, pushToast]
  );

  // Auth Handlers (Firebase Spark Plan + Graceful Local Demo Fallback)
  const signInDemo = useCallback(() => {
    setIsCloudUser(false);
    const res = loginOrCreateDemoAccount();
    setUserData(normalizeUserData(res.data));
    setGeminiKey(loadUserGeminiKey(res.uid));
    setActiveModule('home');
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    // 1. Try Firebase Auth first
    const fbRes = await firebaseSignInEmail(email, password);
    if (fbRes.ok) {
      const uid = fbRes.user.uid;
      setIsCloudUser(true);
      setActiveSessionUid(uid);
      const remote = await loadUserDataFromFirestore(uid);
      const local = loadUserData(uid);
      const data = normalizeUserData(
        remote ||
          local ||
          createSeedUserData({
            uid,
            name: fbRes.user.displayName || email.split('@')[0],
            nickname: (fbRes.user.displayName || email.split('@')[0]).split(' ')[0],
            email,
            onboardingComplete: true,
          })
      );
      saveUserData(uid, data);
      setUserData(data);
      setGeminiKey(loadUserGeminiKey(uid));
      setActiveModule('home');
      return { ok: true };
    }
    // 2. Fallback to local account store if user created a local-only account earlier
    const localRes = loginLocalAccount(email, password);
    if (localRes.ok) {
      setIsCloudUser(false);
      setUserData(normalizeUserData(localRes.data));
      setGeminiKey(loadUserGeminiKey(localRes.uid));
      setActiveModule('home');
      return { ok: true };
    }
    return { ok: false, error: fbRes.error };
  }, []);

  const registerEmail = useCallback(
    async (params: { name: string; nickname: string; email: string; password: string }) => {
      const fbRes = await firebaseSignUpEmail(params.email, params.password, params.name);
      if (fbRes.ok) {
        const uid = fbRes.user.uid;
        setIsCloudUser(true);
        setActiveSessionUid(uid);
        const data = normalizeUserData(
          createSeedUserData({
            uid,
            name: params.name.trim(),
            nickname: params.nickname.trim() || params.name.trim().split(' ')[0],
            email: params.email.trim(),
            onboardingComplete: false,
          })
        );
        data.emergencyContacts = [];
        data.profile.emergencyContactName = '';
        data.profile.emergencyContactPhone = '';
        saveUserData(uid, data);
        await saveUserDataToFirestore(uid, data).catch(() => {});
        setUserData(data);
        setGeminiKey(loadUserGeminiKey(uid));
        setActiveModule('home');
        return { ok: true };
      }
      // Fallback to local registration if Firebase project is unreachable offline
      const localRes = registerLocalAccount(params);
      if (localRes.ok) {
        setIsCloudUser(false);
        const data = normalizeUserData(localRes.data);
        data.emergencyContacts = [];
        data.profile.emergencyContactName = '';
        data.profile.emergencyContactPhone = '';
        setUserData(data);
        setGeminiKey(loadUserGeminiKey(localRes.uid));
        setActiveModule('home');
        return { ok: true };
      }
      return { ok: false, error: fbRes.error };
    },
    []
  );

  const signInGoogle = useCallback(async () => {
    const fbRes = await firebaseSignInGoogle();
    if (!fbRes.ok) return { ok: false, error: fbRes.error };
    const uid = fbRes.user.uid;
    setIsCloudUser(true);
    setActiveSessionUid(uid);
    const remote = await loadUserDataFromFirestore(uid);
    const local = loadUserData(uid);
    const isNewUser = !remote && !local;
    const data = normalizeUserData(
      remote ||
        local ||
        createSeedUserData({
          uid,
          name: fbRes.user.displayName || 'Amma',
          nickname: (fbRes.user.displayName || 'Amma').split(' ')[0],
          email: fbRes.user.email || '',
          onboardingComplete: !isNewUser,
        })
    );
    if (isNewUser) {
      data.emergencyContacts = [];
      data.profile.emergencyContactName = '';
      data.profile.emergencyContactPhone = '';
    }
    saveUserData(uid, data);
    await saveUserDataToFirestore(uid, data).catch(() => {});
    setUserData(data);
    setGeminiKey(loadUserGeminiKey(uid));
    setActiveModule('home');
    return { ok: true };
  }, []);

  const sendPhoneOtp = useCallback(
    async (phoneE164: string, containerId = 'maha-recaptcha-container') => {
      const res = await firebaseSendPhoneOtp(phoneE164, containerId);
      if (res.ok) {
        phoneConfirmationRef.current = res.confirmationResult;
        return { ok: true };
      }
      return { ok: false, error: res.error };
    },
    []
  );

  const verifyPhoneOtp = useCallback(async (otpCode: string) => {
    if (!phoneConfirmationRef.current) {
      return { ok: false, error: 'Please request a new OTP code first.' };
    }
    const res = await firebaseVerifyPhoneOtp(phoneConfirmationRef.current, otpCode);
    if (!res.ok) return { ok: false, error: res.error };
    phoneConfirmationRef.current = null;
    const uid = res.user.uid;
    setIsCloudUser(true);
    setActiveSessionUid(uid);
    const remote = await loadUserDataFromFirestore(uid);
    const local = loadUserData(uid);
    const isNewUser = !remote && !local;
    const data = normalizeUserData(
      remote ||
        local ||
        createSeedUserData({
          uid,
          name: res.user.displayName || 'Amma',
          nickname: (res.user.displayName || 'Amma').split(' ')[0],
          email: res.user.phoneNumber || res.user.email || '',
          onboardingComplete: !isNewUser,
        })
    );
    if (isNewUser) {
      data.emergencyContacts = [];
      data.profile.emergencyContactName = '';
      data.profile.emergencyContactPhone = '';
    }
    saveUserData(uid, data);
    await saveUserDataToFirestore(uid, data).catch(() => {});
    setUserData(data);
    setGeminiKey(loadUserGeminiKey(uid));
    setActiveModule('home');
    return { ok: true };
  }, []);

  const clearPhoneOtpSession = useCallback(() => {
    phoneConfirmationRef.current = null;
    clearPhoneRecaptcha();
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const res = await firebaseSendPasswordReset(email);
    if (res.ok) return { ok: true, message: res.message };
    return { ok: false, error: res.error };
  }, []);

  const signOut = useCallback(() => {
    firebaseSignOutUser().catch(() => {});
    setIsCloudUser(false);
    setActiveSessionUid(null);
    setUserData(null);
    setGeminiKey('');
    setActiveCelebration(null);
    setActiveModule('home');
  }, []);

  const deleteAccount = useCallback(() => {
    if (!userData) return;
    firebaseSignOutUser().catch(() => {});
    deleteUserAccountAndData(userData.profile.uid);
    setIsCloudUser(false);
    setUserData(null);
    setGeminiKey('');
    setActiveCelebration(null);
    setActiveModule('home');
  }, [userData]);

  // Tiered Emergency Contacts (1 Compulsory + Up to 4 Optional)
  const saveEmergencyContacts = useCallback(
    (contacts: EmergencyContact[]): { ok: boolean; error?: string } => {
      const normalized = contacts
        .slice(0, 5)
        .map((c, idx) => ({
          ...c,
          id: c.id || makeId('em'),
          priority: (idx + 1) as 1 | 2 | 3 | 4 | 5,
          name: c.name.trim(),
          relation: c.relation.trim(),
          phone: c.phone.trim(),
        }));
      const check = validateEmergencyContacts(normalized);
      if (!check.valid) return { ok: false, error: check.error };
      const primary = normalized[0];
      mutate((prev) => {
        if (isCloudUser) {
          syncEmergencyContactsToFirestore(prev.profile.uid, normalized).catch(() => {});
        }
        return {
          ...prev,
          emergencyContacts: normalized,
          profile: {
            ...prev.profile,
            emergencyContactName: primary ? `${primary.name} (${primary.relation})` : '',
            emergencyContactPhone: primary?.phone || '',
          },
        };
      });
      pushToast('Emergency Contacts Saved', `${normalized.length} SOS contact${normalized.length > 1 ? 's' : ''} ready for 1-tap help.`, 'success');
      return { ok: true };
    },
    [isCloudUser, mutate, pushToast]
  );

  // Family Cheer Squad (Celebration Contacts)
  const addCelebrationContact = useCallback(
    (contact: Omit<CelebrationContact, 'id'>) => {
      const newContact: CelebrationContact = { ...contact, id: makeId('cheer') };
      mutate((prev) => {
        const next = [newContact, ...(prev.celebrationContacts ?? [])];
        if (isCloudUser) {
          syncCelebrationContactsToFirestore(prev.profile.uid, next).catch(() => {});
        }
        return { ...prev, celebrationContacts: next };
      });
      pushToast('Cheer Squad Updated', `${contact.name} added to your Family Cheer Squad!`, 'success');
    },
    [isCloudUser, mutate, pushToast]
  );

  const updateCelebrationContact = useCallback(
    (id: string, patch: Partial<CelebrationContact>) => {
      mutate((prev) => {
        const next = (prev.celebrationContacts ?? []).map((c) =>
          c.id === id ? { ...c, ...patch } : c
        );
        if (isCloudUser) {
          syncCelebrationContactsToFirestore(prev.profile.uid, next).catch(() => {});
        }
        return { ...prev, celebrationContacts: next };
      });
    },
    [isCloudUser, mutate]
  );

  const deleteCelebrationContact = useCallback(
    (id: string) => {
      mutate((prev) => {
        const next = (prev.celebrationContacts ?? []).filter((c) => c.id !== id);
        if (isCloudUser) {
          syncCelebrationContactsToFirestore(prev.profile.uid, next).catch(() => {});
        }
        return { ...prev, celebrationContacts: next };
      });
    },
    [isCloudUser, mutate]
  );

  const toggleShareableBadge = useCallback(
    (badgeId: ShaktiBadgeId) => {
      mutate((prev) => {
        const current = prev.achievements?.shareableBadges ?? [...ALL_SHAKTI_BADGE_IDS];
        const exists = current.includes(badgeId);
        const nextShareable = exists
          ? current.filter((b) => b !== badgeId)
          : [...current, badgeId];
        const nextAch = {
          ...(prev.achievements ?? createDefaultAchievements()),
          shareableBadges: nextShareable,
        };
        if (isCloudUser) {
          syncAchievementsToFirestore(prev.profile.uid, nextAch).catch(() => {});
        }
        return { ...prev, achievements: nextAch };
      });
    },
    [isCloudUser, mutate]
  );

  const openCelebration = useCallback((payload: CelebrationModalPayload) => {
    setActiveCelebration(payload);
  }, []);

  const dismissCelebration = useCallback(() => {
    setActiveCelebration(null);
  }, []);

  const enableWebPush = useCallback(async () => {
    const uid = userData?.profile.uid || 'local';
    const dayTitle = formatDayThemedNotificationTitle(activeDeityTheme);
    const displayName = getProfileDisplayName(userData?.profile);
    const res = await registerFcmPushToken(uid, {
      title: dayTitle,
      body: `${displayName}, browser notifications are active for your daily reminders & family wishes!`,
      icon: activeDeityTheme.avatarArtwork || '/pwa-192x192.png',
    });
    if (res.ok) {
      if (res.token) setFcmToken(res.token);
      setNotificationMode(res.mode);
      pushToast(dayTitle, res.message, 'success', activeDeityTheme.avatarArtwork);
      return { ok: true, mode: res.mode, message: res.message };
    }
    return { ok: false, message: res.error };
  }, [activeDeityTheme, pushToast, userData?.profile]);

  const toggleDailyPoojaItem = useCallback(
    (itemId: string) => {
      const today = getTodayISO();
      const todayKey = `${today}_${itemId}`;
      const defaultItem = activeDeityTheme.defaultPoojaItems.find((i) => i.id === itemId);
      mutate((prev) => {
        const checks = { ...(prev.dailyPoojaChecks ?? {}) };
        const current = checks[todayKey] ?? defaultItem?.defaultDone ?? false;
        const nextDone = !current;
        checks[todayKey] = nextDone;
        const updated = { ...prev, dailyPoojaChecks: checks };
        if (nextDone) {
          return applyShaktiReward(
            updated,
            'pooja',
            defaultItem?.label || 'Daily Pooja Ritual',
            today
          );
        }
        return updated;
      });
    },
    [activeDeityTheme.defaultPoojaItems, applyShaktiReward, mutate]
  );

  // BYOK Key Handlers
  const saveGeminiKey = useCallback(
    (key: string) => {
      if (!userData) return;
      saveUserGeminiKey(userData.profile.uid, key);
      setGeminiKey(key.trim());
    },
    [userData]
  );

  const removeGeminiKey = useCallback(() => {
    if (!userData) return;
    removeUserGeminiKey(userData.profile.uid);
    setGeminiKey('');
  }, [userData]);

  // Profile & Preferences
  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      mutate((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [mutate]
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      mutate((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          preferences: { ...prev.profile.preferences, ...patch },
        },
      }));
    },
    [mutate]
  );

  const saveProfileAndLocale = useCallback(
    async (
      profilePatch: Partial<UserProfile>,
      preferencesPatch?: Partial<UserPreferences>
    ): Promise<void> => {
      let nextSnapshot: MahaUserData | null = null;
      setUserData((prev) => {
        if (!prev) return prev;
        const syncedNotificationName =
          profilePatch.notificationName !== undefined
            ? profilePatch.notificationName
            : profilePatch.nickname !== undefined
              ? profilePatch.nickname
              : prev.profile.notificationName;
        const next: MahaUserData = {
          ...prev,
          profile: {
            ...prev.profile,
            ...profilePatch,
            notificationName: syncedNotificationName,
            preferences: {
              ...prev.profile.preferences,
              ...(preferencesPatch ?? {}),
            },
          },
        };
        nextSnapshot = next;
        saveUserData(next.profile.uid, next);
        return next;
      });
      if (isCloudUser && nextSnapshot) {
        const snap = nextSnapshot as MahaUserData;
        await saveUserDataToFirestore(snap.profile.uid, snap).catch(() => {});
      }
      pushToast('Profile updated!', 'Your profile & household locale changes have been saved.', 'success');
    },
    [isCloudUser, pushToast]
  );

  // Notification Trigger (strictly uses isolated notificationLanguage + Day-Themed Deity Heading!)
  const triggerPersonalizedNotification = useCallback(
    (
      category: NotificationCategory,
      _title: string,
      params: Record<string, string | number> = {},
      speakOverride?: boolean
    ): string => {
      const profile = userData?.profile;
      const lang = profile?.notificationLanguage ?? 'te-rom';
      const notifName = getProfileDisplayName(profile);
      const prefixAmma = profile?.preferences.prefixAmma ?? false;
      const targetGlasses = profile?.preferences.dailyWaterGoal ?? 8;
      const dayTitle = formatDayThemedNotificationTitle(activeDeityTheme);

      const formatted = formatPersonalizedNotification({
        language: lang,
        name: notifName,
        prefixAmma,
        category,
        params: { targetGlasses, ...params },
      });

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const newNotif: AppNotification = {
        id: makeId('notif'),
        category,
        title: dayTitle,
        params: { targetGlasses, ...params },
        scheduledTime: timeStr,
        read: false,
        completed: false,
        createdAt: getTodayISO(now),
      };

      mutate((prev) => ({
        ...prev,
        notifications: [newNotif, ...prev.notifications],
      }));

      pushToast(dayTitle, formatted, 'accent', activeDeityTheme.avatarArtwork, formatted, 7500);

      const shouldSpeak = speakOverride ?? profile?.preferences.voiceNotifications ?? true;
      if (shouldSpeak) {
        speakWishAloud(formatted, lang, profile?.preferences.voiceRate ?? 1.0);
      }

      void showNativeBrowserNotification(
        dayTitle,
        formatted,
        activeDeityTheme.avatarArtwork || '/pwa-192x192.png'
      );

      return formatted;
    },
    [activeDeityTheme, mutate, pushToast, speakWishAloud, userData?.profile]
  );

  // Water Tracker (+20 Shakti Points upon completing daily water goal 8/8!)
  const logWaterGlass = useCallback(
    (delta: number) => {
      const today = getTodayISO();
      mutate((prev) => {
        const current = prev.dailySummaries[today] ?? { date: today, waterGlasses: 0, steps: 0 };
        const goal = prev.profile.preferences.dailyWaterGoal || 8;
        const nextCount = Math.max(0, Math.min(20, current.waterGlasses + delta));
        const updated: MahaUserData = {
          ...prev,
          dailySummaries: {
            ...prev.dailySummaries,
            [today]: { ...current, waterGlasses: nextCount },
          },
        };
        if (current.waterGlasses < goal && nextCount >= goal) {
          return applyShaktiReward(updated, 'water_goal', `Daily Water Goal (${goal}/${goal} glasses)`, today);
        }
        return updated;
      });
    },
    [applyShaktiReward, mutate]
  );

  // Medicines (interconnected with logs + low-stock alerts)
  const addMedicine = useCallback(
    (med: Omit<Medicine, 'id' | 'createdAt'>) => {
      const newMed: Medicine = { ...med, id: makeId('med'), createdAt: getTodayISO() };
      mutate((prev) => ({ ...prev, medicines: [newMed, ...prev.medicines] }));
      pushToast('Medicine Added', `${med.name} (${med.dosage}) saved to your schedule.`, 'success');
    },
    [mutate, pushToast]
  );

  const updateMedicine = useCallback(
    (id: string, patch: Partial<Medicine>) => {
      mutate((prev) => ({
        ...prev,
        medicines: prev.medicines.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    [mutate]
  );

  const deleteMedicine = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        medicines: prev.medicines.filter((m) => m.id !== id),
      }));
    },
    [mutate]
  );

  const markMedicineDose = useCallback(
    (medicineId: string, slot: 'morning' | 'afternoon' | 'night', status: 'taken' | 'skipped') => {
      const today = getTodayISO();
      let lowStockMed: { name: string; daysLeft: number } | null = null;

      mutate((prev) => {
        const med = prev.medicines.find((m) => m.id === medicineId);
        if (!med) return prev;
        const alreadyLogged = prev.medicineLogs.some(
          (l) => l.medicineId === medicineId && l.date === today && l.slot === slot
        );
        const nextRemaining =
          status === 'taken' && !alreadyLogged
            ? Math.max(0, med.remainingQuantity - 1)
            : med.remainingQuantity;

        const updatedMed: Medicine = { ...med, remainingQuantity: nextRemaining };
        const alerts = computeMedicineAlerts(updatedMed);
        if (status === 'taken' && (alerts.isLowStock || alerts.isOutOfStock)) {
          lowStockMed = { name: med.name, daysLeft: alerts.daysOfStockLeft };
        }

        const filteredLogs = prev.medicineLogs.filter(
          (l) => !(l.medicineId === medicineId && l.date === today && l.slot === slot)
        );
        const updatedState: MahaUserData = {
          ...prev,
          medicines: prev.medicines.map((m) => (m.id === medicineId ? updatedMed : m)),
          medicineLogs: [
            {
              id: makeId('mlog'),
              medicineId,
              medicineName: med.name,
              date: today,
              slot,
              status,
              timestamp: new Date().toISOString(),
            },
            ...filteredLogs,
          ],
        };
        if (status === 'taken' && !alreadyLogged) {
          return applyShaktiReward(updatedState, 'medicine', `${med.name} taken on time`, today);
        }
        return updatedState;
      });

      if (lowStockMed) {
        const info = lowStockMed as { name: string; daysLeft: number };
        triggerPersonalizedNotification('medicine_low_stock', 'Low Medicine Stock Alert', {
          medicineName: info.name,
          daysLeft: info.daysLeft,
        });
      }
    },
    [applyShaktiReward, mutate, triggerPersonalizedNotification]
  );

  // Appointments (interconnected with Calendar!)
  const addAppointment = useCallback(
    (appt: Omit<DoctorAppointment, 'id' | 'createdAt'>) => {
      const id = makeId('appt');
      const newAppt: DoctorAppointment = { ...appt, id, createdAt: getTodayISO() };
      const linkedCal: CalendarEvent = {
        id: `cal_${id}`,
        title: `${appt.doctorName} (${appt.speciality})`,
        date: appt.date,
        time: appt.time,
        category: 'Doctor Appointment',
        recurring: 'none',
        notes: `${appt.hospital} · ${appt.purpose}`,
        linkedEntityId: id,
      };
      mutate((prev) => ({
        ...prev,
        appointments: [newAppt, ...prev.appointments],
        calendarEvents: [linkedCal, ...prev.calendarEvents],
      }));
      pushToast('Appointment Saved', `${appt.doctorName} added to Health and synced to My Calendar.`, 'success');
    },
    [mutate, pushToast]
  );

  const updateAppointment = useCallback(
    (id: string, patch: Partial<DoctorAppointment>) => {
      mutate((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        calendarEvents: prev.calendarEvents.map((ev) =>
          ev.linkedEntityId === id
            ? {
                ...ev,
                date: patch.date ?? ev.date,
                time: patch.time ?? ev.time,
                title: patch.doctorName ? `${patch.doctorName} (${patch.speciality ?? ''})` : ev.title,
              }
            : ev
        ),
      }));
    },
    [mutate]
  );

  const deleteAppointment = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        appointments: prev.appointments.filter((a) => a.id !== id),
        calendarEvents: prev.calendarEvents.filter((ev) => ev.linkedEntityId !== id),
      }));
    },
    [mutate]
  );

  // Health Reports & Skin/Hair
  const addHealthReport = useCallback(
    (report: Omit<HealthReport, 'id' | 'createdAt'>) => {
      const newRep: HealthReport = { ...report, id: makeId('rep'), createdAt: getTodayISO() };
      mutate((prev) => {
        const nextDocs = report.fileName
          ? [
              {
                id: makeId('doc'),
                title: report.title,
                category: 'Medical Report' as const,
                date: report.date,
                fileName: report.fileName,
                fileType: report.fileType || 'application/pdf',
                fileSizeKb: 250,
                dataUrl: report.fileDataUrl,
                notes: report.labName,
              },
              ...prev.documents,
            ]
          : prev.documents;
        return {
          ...prev,
          healthReports: [newRep, ...prev.healthReports],
          documents: nextDocs,
        };
      });
      pushToast('Health Report Saved', `"${report.title}" stored privately.`, 'success');
    },
    [mutate, pushToast]
  );

  const updateHealthReport = useCallback(
    (id: string, patch: Partial<HealthReport>) => {
      mutate((prev) => ({
        ...prev,
        healthReports: prev.healthReports.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    },
    [mutate]
  );

  const deleteHealthReport = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        healthReports: prev.healthReports.filter((r) => r.id !== id),
      }));
    },
    [mutate]
  );

  const addSkinLog = useCallback(
    (log: Omit<SkinLog, 'id'>) => {
      mutate((prev) => ({ ...prev, skinLogs: [{ ...log, id: makeId('skin') }, ...prev.skinLogs] }));
      pushToast('Skin Care Logged', 'Today’s routine and notes saved.', 'success');
    },
    [mutate, pushToast]
  );

  const addHairLog = useCallback(
    (log: Omit<HairLog, 'id'>) => {
      mutate((prev) => ({ ...prev, hairLogs: [{ ...log, id: makeId('hair') }, ...prev.hairLogs] }));
      pushToast('Hair Care Logged', 'Hair care schedule entry saved.', 'success');
    },
    [mutate, pushToast]
  );

  // Food & Recipes (+10 Shakti Points)
  const addFoodLog = useCallback(
    (log: Omit<FoodLog, 'id' | 'createdAt'>) => {
      const today = getTodayISO();
      const entry: FoodLog = { ...log, id: makeId('food'), createdAt: today };
      mutate((prev) =>
        applyShaktiReward(
          { ...prev, foodLogs: [entry, ...prev.foodLogs] },
          'meal',
          `Logged meal: ${log.foodName}`,
          today
        )
      );
    },
    [applyShaktiReward, mutate]
  );

  const deleteFoodLog = useCallback(
    (id: string) => {
      mutate((prev) => ({ ...prev, foodLogs: prev.foodLogs.filter((f) => f.id !== id) }));
    },
    [mutate]
  );

  const addRecipeToShopping = useCallback(
    (recipe: RecipeItem): number => {
      let addedCount = 0;
      mutate((prev) => {
        const existingNames = new Set(
          prev.shoppingItems.filter((s) => !s.purchased).map((s) => s.name.toLowerCase())
        );
        const newItems: ShoppingItem[] = [];
        for (const ing of recipe.ingredients) {
          if (!existingNames.has(ing.name.toLowerCase())) {
            newItems.push({
              id: makeId('shop'),
              listName: 'Recipe Ingredients',
              name: ing.name,
              category: ing.category,
              quantity: ing.quantity,
              estimatedPrice: 60,
              priority: 'normal',
              purchased: false,
              addedFromRecipe: recipe.title,
              createdAt: getTodayISO(),
            });
            addedCount++;
          }
        }
        return {
          ...prev,
          shoppingItems: [...newItems, ...prev.shoppingItems],
        };
      });
      pushToast(
        'Added to Shopping',
        addedCount > 0
          ? `${addedCount} ingredients from "${recipe.title}" added to Shopping.`
          : 'All ingredients are already on your Shopping list.',
        'success'
      );
      return addedCount;
    },
    [mutate, pushToast]
  );

  // Fitness (+25 Shakti Points)
  const addFitnessLog = useCallback(
    (log: Omit<FitnessLog, 'id'>) => {
      const newLog: FitnessLog = { ...log, id: makeId('fit') };
      mutate((prev) => {
        const summary = prev.dailySummaries[log.date] ?? { date: log.date, waterGlasses: 0, steps: 0 };
        const updated: MahaUserData = {
          ...prev,
          fitnessLogs: [newLog, ...prev.fitnessLogs],
          dailySummaries: {
            ...prev.dailySummaries,
            [log.date]: { ...summary, steps: summary.steps + log.steps },
          },
        };
        return applyShaktiReward(
          updated,
          'fitness',
          log.steps > 0 ? `Walked ${log.steps.toLocaleString('en-IN')} steps` : `${log.durationMin} min ${log.activityType}`,
          log.date || getTodayISO()
        );
      });
    },
    [applyShaktiReward, mutate]
  );

  // Tasks & Home Management (+10 Shakti Points on task completion)
  const addTask = useCallback(
    (task: Omit<TaskItem, 'id' | 'createdAt'>) => {
      mutate((prev) => ({
        ...prev,
        tasks: [{ ...task, id: makeId('task'), createdAt: getTodayISO() }, ...prev.tasks],
      }));
      pushToast('Task Added', `"${task.title}" added to My Tasks.`, 'success');
    },
    [mutate, pushToast]
  );

  const toggleTask = useCallback(
    (id: string) => {
      const today = getTodayISO();
      mutate((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        const becomingDone = Boolean(target && !target.completed);
        const updated: MahaUserData = {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
        };
        if (becomingDone && target) {
          return applyShaktiReward(updated, 'task', `Completed: ${target.title}`, today);
        }
        return updated;
      });
    },
    [applyShaktiReward, mutate]
  );

  const deleteTask = useCallback(
    (id: string) => {
      mutate((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    },
    [mutate]
  );

  const addHomeBill = useCallback(
    (bill: Omit<HomeBill, 'id'>) => {
      mutate((prev) => ({ ...prev, homeBills: [{ ...bill, id: makeId('bill') }, ...prev.homeBills] }));
      pushToast('Bill Reminder Added', `${bill.title} (₹${bill.amount}) scheduled.`, 'success');
    },
    [mutate, pushToast]
  );

  const toggleBillPaid = useCallback(
    (id: string) => {
      mutate((prev) => {
        const bill = prev.homeBills.find((b) => b.id === id);
        if (!bill) return prev;
        const nextPaid = !bill.paid;
        const nextExpenses = nextPaid
          ? [
              {
                id: makeId('exp'),
                date: getTodayISO(),
                title: bill.title,
                type: 'expense' as const,
                category: 'Bills' as const,
                amount: bill.amount,
                notes: 'Marked paid from Home Bills',
              },
              ...prev.expenses,
            ]
          : prev.expenses;
        return {
          ...prev,
          homeBills: prev.homeBills.map((b) => (b.id === id ? { ...b, paid: nextPaid } : b)),
          expenses: nextExpenses,
        };
      });
    },
    [mutate]
  );

  const addHomeMaintenance = useCallback(
    (item: Omit<HomeMaintenanceItem, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        homeMaintenance: [{ ...item, id: makeId('maint') }, ...prev.homeMaintenance],
      }));
    },
    [mutate]
  );

  const deleteHomeMaintenance = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        homeMaintenance: prev.homeMaintenance.filter((m) => m.id !== id),
      }));
    },
    [mutate]
  );

  // Shopping
  const addShoppingItem = useCallback(
    (item: Omit<ShoppingItem, 'id' | 'createdAt'>) => {
      mutate((prev) => ({
        ...prev,
        shoppingItems: [{ ...item, id: makeId('shop'), createdAt: getTodayISO() }, ...prev.shoppingItems],
      }));
    },
    [mutate]
  );

  const toggleShoppingItem = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        shoppingItems: prev.shoppingItems.map((s) => (s.id === id ? { ...s, purchased: !s.purchased } : s)),
      }));
    },
    [mutate]
  );

  const deleteShoppingItem = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        shoppingItems: prev.shoppingItems.filter((s) => s.id !== id),
      }));
    },
    [mutate]
  );

  // Money
  const addExpense = useCallback(
    (exp: Omit<ExpenseItem, 'id'>) => {
      mutate((prev) => ({ ...prev, expenses: [{ ...exp, id: makeId('exp') }, ...prev.expenses] }));
      pushToast(exp.type === 'income' ? 'Income Added' : 'Expense Recorded', `${exp.title} · ₹${exp.amount}`, 'success');
    },
    [mutate, pushToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      mutate((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    },
    [mutate]
  );

  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id'>) => {
      mutate((prev) => ({ ...prev, savingsGoals: [{ ...goal, id: makeId('sav') }, ...prev.savingsGoals] }));
    },
    [mutate]
  );

  const updateSavingsGoal = useCallback(
    (id: string, savedAmount: number) => {
      mutate((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) => (g.id === id ? { ...g, savedAmount } : g)),
      }));
    },
    [mutate]
  );

  // Calendar
  const addCalendarEvent = useCallback(
    (ev: Omit<CalendarEvent, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        calendarEvents: [{ ...ev, id: makeId('cal') }, ...prev.calendarEvents],
      }));
      pushToast('Event Scheduled', `"${ev.title}" added to My Calendar.`, 'success');
    },
    [mutate, pushToast]
  );

  const updateCalendarEvent = useCallback(
    (id: string, patch: Partial<CalendarEvent>) => {
      mutate((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
    },
    [mutate]
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
      }));
    },
    [mutate]
  );

  // Devotional (Sankalp links to Calendar!)
  const addSankalp = useCallback(
    (sankalp: Omit<SankalpItem, 'id' | 'createdAt'>) => {
      const id = makeId('sank');
      const newSankalp: SankalpItem = { ...sankalp, id, createdAt: getTodayISO() };
      mutate((prev) => {
        const extraCal = sankalp.plannedDate
          ? [
              {
                id: `cal_${id}`,
                title: `Sankalp: ${sankalp.title}`,
                date: sankalp.plannedDate,
                category: 'Pooja' as const,
                recurring: 'none' as const,
                notes: `${sankalp.preferredTemple} · ${sankalp.intention}`,
                linkedEntityId: id,
              },
            ]
          : [];
        return {
          ...prev,
          sankalps: [newSankalp, ...prev.sankalps],
          calendarEvents: [...extraCal, ...prev.calendarEvents],
        };
      });
      pushToast('Sankalp Saved', `"${sankalp.title}" added to Devotional Space & Calendar.`, 'success');
    },
    [mutate, pushToast]
  );

  const toggleSankalpStatus = useCallback(
    (id: string) => {
      const today = getTodayISO();
      mutate((prev) => {
        const target = prev.sankalps.find((s) => s.id === id);
        const becomingDone = Boolean(target && target.status !== 'completed');
        const updated: MahaUserData = {
          ...prev,
          sankalps: prev.sankalps.map((s) =>
            s.id === id ? { ...s, status: s.status === 'completed' ? 'pending' : 'completed' } : s
          ),
        };
        if (becomingDone && target) {
          return applyShaktiReward(updated, 'pooja', `Sankalp fulfilled: ${target.title}`, today);
        }
        return updated;
      });
    },
    [applyShaktiReward, mutate]
  );

  const deleteSankalp = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        sankalps: prev.sankalps.filter((s) => s.id !== id),
      }));
    },
    [mutate]
  );

  const addTempleVisit = useCallback(
    (visit: Omit<TempleVisit, 'id'>) => {
      const id = makeId('tv');
      mutate((prev) => ({
        ...prev,
        templeVisits: [{ ...visit, id }, ...prev.templeVisits],
        calendarEvents: visit.plannedDate
          ? [
              {
                id: `cal_${id}`,
                title: `Temple Visit: ${visit.templeName}`,
                date: visit.plannedDate,
                category: 'Pooja',
                recurring: 'none',
                notes: visit.location,
                linkedEntityId: id,
              },
              ...prev.calendarEvents,
            ]
          : prev.calendarEvents,
      }));
      pushToast('Temple Visit Planned', `${visit.templeName} synced with My Calendar.`, 'success');
    },
    [mutate, pushToast]
  );

  const toggleTempleChecklistItem = useCallback(
    (visitId: string, itemId: string) => {
      mutate((prev) => ({
        ...prev,
        templeVisits: prev.templeVisits.map((v) =>
          v.id === visitId
            ? {
                ...v,
                checklist: v.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
              }
            : v
        ),
      }));
    },
    [mutate]
  );

  const addPoojaPlan = useCallback(
    (plan: Omit<PoojaPlan, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        poojaPlans: [{ ...plan, id: makeId('pooja') }, ...prev.poojaPlans],
      }));
    },
    [mutate]
  );

  const togglePoojaItem = useCallback(
    (planId: string, itemId: string) => {
      mutate((prev) => ({
        ...prev,
        poojaPlans: prev.poojaPlans.map((p) =>
          p.id === planId
            ? { ...p, items: p.items.map((i) => (i.id === itemId ? { ...i, ready: !i.ready } : i)) }
            : p
        ),
      }));
    },
    [mutate]
  );

  const pushPoojaItemsToShopping = useCallback(
    (plan: PoojaPlan): number => {
      let count = 0;
      mutate((prev) => {
        const missing = plan.items.filter((i) => !i.ready);
        const added: ShoppingItem[] = missing.map((item) => {
          count++;
          return {
            id: makeId('shop'),
            listName: 'Pooja Essentials',
            name: item.name,
            category: item.category === 'Grocery' || item.category === 'Prasadam' ? 'Groceries' : 'Household',
            quantity: '1 pack',
            estimatedPrice: 80,
            priority: 'normal',
            purchased: false,
            addedFromRecipe: plan.name,
            createdAt: getTodayISO(),
          };
        });
        return { ...prev, shoppingItems: [...added, ...prev.shoppingItems] };
      });
      pushToast('Pooja Items Added', `${count} remaining items added to Shopping List.`, 'success');
      return count;
    },
    [mutate, pushToast]
  );

  const addDevotionalJournal = useCallback(
    (entry: Omit<DevotionalJournalEntry, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        devotionalJournal: [{ ...entry, id: makeId('dj') }, ...prev.devotionalJournal],
      }));
    },
    [mutate]
  );

  // Watch & Learn
  const addSavedVideo = useCallback(
    (video: Omit<SavedVideo, 'id' | 'savedAt'>) => {
      mutate((prev) => ({
        ...prev,
        savedVideos: [{ ...video, id: makeId('vid'), savedAt: getTodayISO() }, ...prev.savedVideos],
      }));
      pushToast('Video Saved', `"${video.title}" added to ${video.playlist}.`, 'success');
    },
    [mutate, pushToast]
  );

  const deleteSavedVideo = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        savedVideos: prev.savedVideos.filter((v) => v.id !== id),
      }));
    },
    [mutate]
  );

  // Family Connect (birthdays auto-create annual Calendar Events!)
  const addFamilyMember = useCallback(
    (member: Omit<FamilyMember, 'id'>) => {
      const id = makeId('fam');
      mutate((prev) => {
        const newEvents: CalendarEvent[] = [];
        if (member.birthday) {
          newEvents.push({
            id: `cal_bday_${id}`,
            title: `${member.name}'s Birthday`,
            date: member.birthday,
            category: 'Birthday',
            recurring: 'yearly',
            notes: `${member.relation} · Auto-synced from Family Connect`,
            linkedEntityId: id,
          });
        }
        if (member.anniversary) {
          newEvents.push({
            id: `cal_anniv_${id}`,
            title: `${member.name}'s Anniversary`,
            date: member.anniversary,
            category: 'Anniversary',
            recurring: 'yearly',
            notes: `${member.relation} · Auto-synced from Family Connect`,
            linkedEntityId: id,
          });
        }
        return {
          ...prev,
          familyMembers: [{ ...member, id }, ...prev.familyMembers],
          calendarEvents: [...newEvents, ...prev.calendarEvents],
        };
      });
      pushToast('Family Profile Added', `${member.name} saved${member.birthday ? ' & birthday synced to Calendar' : ''}.`, 'success');
    },
    [mutate, pushToast]
  );

  const updateFamilyMember = useCallback(
    (id: string, patch: Partial<FamilyMember>) => {
      mutate((prev) => ({
        ...prev,
        familyMembers: prev.familyMembers.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      }));
    },
    [mutate]
  );

  const deleteFamilyMember = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        familyMembers: prev.familyMembers.filter((f) => f.id !== id),
      }));
    },
    [mutate]
  );

  // Diary & Documents (+10 Shakti Points)
  const addDiaryEntry = useCallback(
    (entry: Omit<DiaryEntry, 'id' | 'createdAt'>) => {
      const today = getTodayISO();
      mutate((prev) =>
        applyShaktiReward(
          {
            ...prev,
            diaryEntries: [{ ...entry, id: makeId('diary'), createdAt: today }, ...prev.diaryEntries],
          },
          'diary',
          `Diary reflection: ${entry.title || 'Private Note'}`,
          today
        )
      );
    },
    [applyShaktiReward, mutate]
  );

  const toggleDiaryFavorite = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        diaryEntries: prev.diaryEntries.map((d) => (d.id === id ? { ...d, isFavorite: !d.isFavorite } : d)),
      }));
    },
    [mutate]
  );

  const deleteDiaryEntry = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        diaryEntries: prev.diaryEntries.filter((d) => d.id !== id),
      }));
    },
    [mutate]
  );

  const addDocument = useCallback(
    (doc: Omit<VaultDocument, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        documents: [{ ...doc, id: makeId('doc') }, ...prev.documents],
      }));
      pushToast('Document Uploaded', `"${doc.title}" saved in My Documents.`, 'success');
    },
    [mutate, pushToast]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== id),
      }));
    },
    [mutate]
  );

  // Notifications Management
  const markNotificationRead = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [mutate]
  );

  const markNotificationCompleted = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true, completed: true } : n)),
      }));
    },
    [mutate]
  );

  const snoozeNotification = useCallback(
    (id: string, minutes = 30) => {
      const until = new Date(Date.now() + minutes * 60000);
      const label = `${String(until.getHours()).padStart(2, '0')}:${String(until.getMinutes()).padStart(2, '0')}`;
      mutate((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, snoozedUntil: label, read: true } : n)),
      }));
      pushToast('Snoozed', `Reminder snoozed until ${label}.`, 'accent');
    },
    [mutate, pushToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    mutate((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [mutate]);

  // AI Chat + Structured Function Execution (only after user confirmation!)
  const appendChatMessage = useCallback(
    (msg: ChatMessage) => {
      mutate((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory.slice(-40), msg],
      }));
    },
    [mutate]
  );

  const updateChatActionStatus = useCallback(
    (msgId: string, actionId: string, status: PendingAIAction['status']) => {
      mutate((prev) => ({
        ...prev,
        chatHistory: prev.chatHistory.map((m) =>
          m.id === msgId && m.pendingActions
            ? {
                ...m,
                pendingActions: m.pendingActions.map((a) => (a.id === actionId ? { ...a, status } : a)),
              }
            : m
        ),
      }));
    },
    [mutate]
  );

  const executeConfirmedAIAction = useCallback(
    (action: PendingAIAction): { ok: boolean; summary: string } => {
      const args = action.args;
      const today = getTodayISO();
      try {
        switch (action.name) {
          case 'add_shopping_item':
            addShoppingItem({
              listName: 'MAHA AI Quick List',
              name: String(args.name || '').trim(),
              quantity: String(args.quantity || '1 unit'),
              category: (args.category as ShoppingItem['category']) || 'Groceries',
              estimatedPrice: Number(args.estimatedPrice) || 80,
              priority: 'normal',
              purchased: false,
            });
            return { ok: true, summary: `Saved "${String(args.name)}" to Shopping List.` };
          case 'create_task':
            addTask({
              title: String(args.title || '').trim(),
              category: (args.category as TaskItem['category']) || 'Personal',
              dueDate: String(args.dueDate || today),
              reminderTime: args.reminderTime ? String(args.reminderTime) : undefined,
              priority: (args.priority as TaskItem['priority']) || 'medium',
              recurring: 'none',
              completed: false,
            });
            return { ok: true, summary: `Saved task "${String(args.title)}" to My Tasks.` };
          case 'add_calendar_event':
            addCalendarEvent({
              title: String(args.title || '').trim(),
              date: String(args.date || today),
              time: args.time ? String(args.time) : undefined,
              category: (args.category as CalendarEvent['category']) || 'Personal',
              recurring: 'none',
              notes: args.notes ? String(args.notes) : undefined,
            });
            return { ok: true, summary: `Scheduled "${String(args.title)}" on My Calendar.` };
          case 'log_food':
            addFoodLog({
              date: today,
              mealType: (args.mealType as FoodLog['mealType']) || 'lunch',
              foodName: String(args.foodName || '').trim(),
              quantity: String(args.quantity || '1 serving'),
              calories: Number(args.calories) || 280,
              protein: Number(args.protein) || 9,
              carbs: Number(args.carbs) || 38,
              fat: Number(args.fat) || 8,
              fibre: Number(args.fibre) || 5,
              isApproximate: true,
            });
            return { ok: true, summary: `Logged "${String(args.foodName)}" in Food & Nutrition.` };
          case 'add_sankalp':
            addSankalp({
              title: String(args.title || '').trim(),
              intention: String(args.intention || 'Peace & family wellbeing'),
              reason: 'Personal devotion',
              occasion: 'Daily Sankalp',
              preferredTemple: String(args.preferredTemple || 'Home Mandir'),
              poojaDetails: 'Offer lamp and prayers',
              plannedDate: String(args.plannedDate || today),
              status: 'pending',
              privateNotes: '',
            });
            return { ok: true, summary: `Saved Sankalp "${String(args.title)}" in Devotional Space.` };
          case 'save_diary_note':
          case 'add_diary_entry':
            addDiaryEntry({
              date: today,
              title: String(args.title || 'Daily Reflection'),
              content: String(args.content || ''),
              mood: (String(args.mood || 'peaceful').toLowerCase() as DiaryEntry['mood']) || 'peaceful',
              isFavorite: false,
            });
            return { ok: true, summary: `Saved diary note "${String(args.title)}" in My Diary.` };
          case 'add_medicine':
            addMedicine({
              name: String(args.name || '').trim(),
              dosage: String(args.dosage || '1 tablet'),
              instructions: String(args.instructions || 'As advised by doctor'),
              doctorName: 'Self-entered via MAHA AI',
              startDate: today,
              schedule: [
                { slot: 'morning', time: '08:00', enabled: true },
                { slot: 'afternoon', time: '14:00', enabled: false },
                { slot: 'night', time: '21:00', enabled: false },
              ],
              totalQuantity: Number(args.totalQuantity) || 30,
              remainingQuantity: Number(args.totalQuantity) || 30,
              expiryDate: '',
              status: 'active',
            });
            return { ok: true, summary: `Saved medicine "${String(args.name)}" to My Health.` };
          default:
            return { ok: false, summary: `Unsupported action: ${action.name}` };
        }
      } catch {
        return { ok: false, summary: 'Could not save action. Please try manually.' };
      }
    },
    [addCalendarEvent, addDiaryEntry, addFoodLog, addMedicine, addSankalp, addShoppingItem, addTask]
  );

  const clearChatHistory = useCallback(() => {
    mutate((prev) => ({ ...prev, chatHistory: [] }));
  }, [mutate]);

  const exportAllUserDataJSON = useCallback(() => {
    if (!userData) return '{}';
    // Explicitly excludes BYOK Gemini API key (stored separately)
    return JSON.stringify(userData, null, 2);
  }, [userData]);

  const value: MahaContextValue = {
    isAuthenticated: Boolean(userData),
    userData,
    activeModule,
    setActiveModule,
    globalSearch,
    setGlobalSearch,
    activeDeityTheme,
    ui,
    geminiKey,
    saveGeminiKey,
    removeGeminiKey,
    toasts,
    dismissToast,
    pushToast,
    speakTextAloud,
    isCloudUser,
    signInDemo,
    signInEmail,
    registerEmail,
    signInGoogle,
    sendPhoneOtp,
    verifyPhoneOtp,
    clearPhoneOtpSession,
    resetPassword,
    signOut,
    deleteAccount,
    saveEmergencyContacts,
    addCelebrationContact,
    updateCelebrationContact,
    deleteCelebrationContact,
    toggleShareableBadge,
    activeCelebration,
    openCelebration,
    dismissCelebration,
    fcmToken,
    notificationMode,
    enableWebPush,
    toggleDailyPoojaItem,
    updateProfile,
    updatePreferences,
    saveProfileAndLocale,
    logWaterGlass,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    markMedicineDose,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    addHealthReport,
    updateHealthReport,
    deleteHealthReport,
    addSkinLog,
    addHairLog,
    addFoodLog,
    deleteFoodLog,
    addRecipeToShopping,
    addFitnessLog,
    addTask,
    toggleTask,
    deleteTask,
    addHomeBill,
    toggleBillPaid,
    addHomeMaintenance,
    deleteHomeMaintenance,
    addShoppingItem,
    toggleShoppingItem,
    deleteShoppingItem,
    addExpense,
    deleteExpense,
    addSavingsGoal,
    updateSavingsGoal,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    addSankalp,
    toggleSankalpStatus,
    deleteSankalp,
    addTempleVisit,
    toggleTempleChecklistItem,
    addPoojaPlan,
    togglePoojaItem,
    pushPoojaItemsToShopping,
    addDevotionalJournal,
    addSavedVideo,
    deleteSavedVideo,
    addFamilyMember,
    updateFamilyMember,
    deleteFamilyMember,
    addDiaryEntry,
    toggleDiaryFavorite,
    deleteDiaryEntry,
    addDocument,
    deleteDocument,
    triggerPersonalizedNotification,
    markNotificationRead,
    markNotificationCompleted,
    snoozeNotification,
    markAllNotificationsRead,
    appendChatMessage,
    updateChatActionStatus,
    executeConfirmedAIAction,
    clearChatHistory,
    exportAllUserDataJSON,
  };

  return <MahaContext.Provider value={value}>{children}</MahaContext.Provider>;
};

export function useMaha(): MahaContextValue {
  const ctx = useContext(MahaContext);
  if (!ctx) {
    throw new Error('useMaha must be used inside MahaProvider');
  }
  return ctx;
}
