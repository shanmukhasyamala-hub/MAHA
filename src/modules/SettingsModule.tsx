import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Download,
  Globe,
  HeartHandshake,
  Moon,
  Palette,
  Plus,
  Share2,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { testGeminiConnection } from '../services/geminiService';
import type {
  AppLanguage,
  DayOfWeekIndex,
  FontSizeScale,
  NotificationLanguage,
} from '../types/maha';
import { DEITY_THEMES, DEITY_WEEK_ORDER } from '../utils/deityThemes';
import { calculateAge } from '../utils/healthLogic';
import { formatPersonalizedNotification } from '../utils/notificationEngine';
import { getFirebaseEnvStatus } from '../utils/storageEngine';
import { DeityMotifIcon } from '../components/DeityMotifIcon';
import { ShaktiBadgesSection } from '../components/ShaktiBadgesSection';

type SettingsTab = 'theme' | 'notifications' | 'cheer' | 'ai' | 'profile' | 'privacy';

export const SettingsModule: React.FC = () => {
  const {
    userData,
    activeDeityTheme,
    updateProfile,
    updatePreferences,
    triggerPersonalizedNotification,
    exportAllUserDataJSON,
    deleteAccount,
    pushToast,
    isCloudUser,
    fcmToken,
    enableWebPush,
    addCelebrationContact,
    updateCelebrationContact,
    deleteCelebrationContact,
    openCelebration,
  } = useMaha();

  const [tab, setTab] = useState<SettingsTab>('theme');
  const [testingAI, setTestingAI] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [enablingPush, setEnablingPush] = useState(false);
  const [pushStatus, setPushStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState('');
  const [squadName, setSquadName] = useState('');
  const [squadRel, setSquadRel] = useState('');
  const [squadPhone, setSquadPhone] = useState('');
  const [squadEmail, setSquadEmail] = useState('');

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const firebaseStatus = getFirebaseEnvStatus();

  if (!userData) return null;

  const { profile } = userData;
  const prefs = profile.preferences;
  const age = calculateAge(profile.dateOfBirth);

  const notifName = profile.notificationName || profile.nickname || profile.name;
  const waterPreview = formatPersonalizedNotification({
    language: profile.notificationLanguage,
    name: notifName,
    prefixAmma: prefs.prefixAmma,
    category: 'water',
  });
  const medPreview = formatPersonalizedNotification({
    language: profile.notificationLanguage,
    name: notifName,
    prefixAmma: prefs.prefixAmma,
    category: 'medicine',
    params: { medicineName: 'Vitamin D', timing: 'lunch' },
  });
  const devoPreview = formatPersonalizedNotification({
    language: profile.notificationLanguage,
    name: notifName,
    prefixAmma: prefs.prefixAmma,
    category: 'devotional',
    params: { poojaName: 'Sandhya Deepam' },
  });

  const handleTestAI = async () => {
    setTestingAI(true);
    setAiStatus(null);
    const res = await testGeminiConnection();
    if (res.ok) {
      setAiStatus({ ok: true, message: res.message });
    } else {
      setAiStatus({ ok: false, message: res.error });
    }
    setTestingAI(false);
  };

  const handleEnablePush = async () => {
    setEnablingPush(true);
    setPushStatus(null);
    const res = await enableWebPush();
    setPushStatus(res);
    setEnablingPush(false);
  };

  const handleExport = () => {
    const json = exportAllUserDataJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maha_backup_${profile.nickname || 'user'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Export Complete', 'Your personal MAHA JSON backup has been downloaded.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
        {[
          { id: 'theme' as SettingsTab, label: 'Theme & Deity Cycle', icon: Palette },
          { id: 'notifications' as SettingsTab, label: 'Notifications & Language', icon: Bell },
          { id: 'cheer' as SettingsTab, label: 'Family Cheer Squad', icon: HeartHandshake },
          { id: 'ai' as SettingsTab, label: 'AI Companion', icon: Sparkles },
          { id: 'profile' as SettingsTab, label: 'Profile & Locale', icon: User },
          { id: 'privacy' as SettingsTab, label: 'Privacy, Cloud & Data', icon: Shield },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium cursor-pointer ${
              tab === id
                ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                : 'text-[var(--maha-text-muted)]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: THEME & 7-DAY DEITY CYCLE */}
      {tab === 'theme' && (
        <div className="space-y-6">
          <section className="maha-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold">7-Day Automatic Deity Theme Cycle</h2>
                <p className="text-xs text-[var(--maha-text-muted)] mt-1">
                  Active Theme: <strong className="text-[var(--deity-accent)]">{activeDeityTheme.englishDay} ({activeDeityTheme.teluguDay}) · {activeDeityTheme.deityName}</strong>
                </p>
              </div>
              <label className="inline-flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.autoDeityTheme}
                  onChange={(e) => updatePreferences({ autoDeityTheme: e.target.checked })}
                  className="w-4 h-4 accent-[var(--deity-accent)]"
                />
                <span>Auto-switch Daily Deity Theme</span>
              </label>
            </div>

            <div>
              <label htmlFor="manual-deity" className="block text-xs font-medium text-[var(--maha-text-muted)] mb-2">
                Preview or Lock Any Weekly Deity Theme (Manual Override)
              </label>
              <select
                id="manual-deity"
                value={prefs.autoDeityTheme ? activeDeityTheme.dayIndex : prefs.manualDeityDay}
                onChange={(e) =>
                  updatePreferences({
                    autoDeityTheme: false,
                    manualDeityDay: Number(e.target.value) as DayOfWeekIndex,
                  })
                }
                className="w-full sm:w-96 px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              >
                {DEITY_WEEK_ORDER.map((dayIdx) => {
                  const th = DEITY_THEMES[dayIdx];
                  return (
                    <option key={dayIdx} value={dayIdx}>
                      {th.englishDay} ({th.teluguDay}) — {th.deityName} ({th.greeting})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {DEITY_WEEK_ORDER.map((dayIdx) => {
                const th = DEITY_THEMES[dayIdx];
                const isSelected = activeDeityTheme.dayIndex === dayIdx;
                return (
                  <button
                    key={dayIdx}
                    type="button"
                    onClick={() =>
                      updatePreferences({
                        autoDeityTheme: false,
                        manualDeityDay: dayIdx,
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)]'
                        : 'border-[var(--maha-border)] bg-[var(--maha-bg)] hover:bg-[var(--maha-surface-alt)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold" style={{ color: th.light.accent }}>
                        {th.englishDay} · {th.teluguDay}
                      </span>
                      <DeityMotifIcon motif={th.motif} className="w-4 h-4" />
                    </div>
                    <p className="font-display text-sm font-semibold mt-1">{th.deityName}</p>
                    <p className="text-[11px] text-[var(--maha-text-muted)] mt-0.5 truncate">{th.greeting}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="maha-card p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="font-display text-base font-semibold">Light &amp; Dark Appearance</h3>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => updatePreferences({ darkMode: false })}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium cursor-pointer ${
                    !prefs.darkMode
                      ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                      : 'border-[var(--maha-border)]'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>Warm Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => updatePreferences({ darkMode: true })}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium cursor-pointer ${
                    prefs.darkMode
                      ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                      : 'border-[var(--maha-border)]'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>Calm Dark</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold">Accessibility &amp; Comfort</h3>
              <div className="flex items-center gap-2">
                {(['small', 'medium', 'large'] as FontSizeScale[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updatePreferences({ fontSize: sz })}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium capitalize cursor-pointer ${
                      prefs.fontSize === sz
                        ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)]'
                        : 'border-[var(--maha-border)]'
                    }`}
                  >
                    Text: {sz}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.highContrast}
                  onChange={(e) => updatePreferences({ highContrast: e.target.checked })}
                />
                <span>Accessible High-Contrast Borders &amp; Text</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.reducedMotion}
                  onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
                />
                <span>Reduced-Motion Mode</span>
              </label>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: ISOLATED NOTIFICATION LANGUAGE & APP LANGUAGE */}
      {tab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* App UI Language & Quick Reminder Tests */}
          <div className="lg:col-span-5 space-y-6">
            <section className="maha-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-[var(--deity-accent)]" />
                <h2 className="font-display text-lg font-semibold">Main App UI Language</h2>
              </div>
              <p className="text-xs text-[var(--maha-text-muted)]">
                Changes navigation menus and dashboard headers. Completely separate from your Notification Language.
              </p>
              <div className="grid grid-cols-2 gap-3">
                {(['en', 'te'] as AppLanguage[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => updateProfile({ preferredLanguage: lang })}
                    className={`py-3 px-4 rounded-xl border text-sm font-medium cursor-pointer ${
                      profile.preferredLanguage === lang
                        ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                        : 'border-[var(--maha-border)]'
                    }`}
                  >
                    {lang === 'en' ? 'English' : 'తెలుగు (Telugu)'}
                  </button>
                ))}
              </div>
            </section>

            <section className="maha-card p-6 space-y-3">
              <h3 className="font-display text-base font-semibold">Phone &amp; Browser Push Alerts (FCM)</h3>
              <p className="text-xs text-[var(--maha-text-muted)]">
                Receive day-themed deity water, medicine, and pooja reminders even when MAHA is minimized.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={enablingPush}
                  onClick={() => void handleEnablePush()}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--deity-accent)' }}
                >
                  {enablingPush
                    ? 'Enabling Push...'
                    : fcmToken
                      ? 'Web Push Active ✓'
                      : 'Enable Phone / Browser Push'}
                </button>
              </div>
              {pushStatus && (
                <p
                  className={`text-xs ${
                    pushStatus.ok
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {pushStatus.message}
                </p>
              )}
            </section>

            <section className="maha-card p-6 space-y-3">
              <h3 className="font-display text-base font-semibold">Try Day-Themed Reminders</h3>
              <p className="text-xs text-[var(--maha-text-muted)]">
                Trigger live alerts in your chosen notification language without changing your main interface.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => triggerPersonalizedNotification('water', 'Hydration Reminder', {})}
                  className="px-3 py-2 rounded-xl border border-[var(--maha-border)] text-xs font-medium hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                >
                  Test Water Alert
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerPersonalizedNotification('medicine', 'Medicine Reminder', {
                      medicineName: 'Vitamin D',
                      timing: 'lunch',
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-[var(--maha-border)] text-xs font-medium hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                >
                  Test Medicine Alert
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerPersonalizedNotification('devotional', 'Devotional Reminder', {
                      poojaName: 'Sandhya Deepam',
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-[var(--maha-border)] text-xs font-medium hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                >
                  Test Pooja Alert
                </button>
              </div>
            </section>
          </div>

          {/* STRICTLY ISOLATED NOTIFICATION LANGUAGE & PERSONALIZATION */}
          <section className="lg:col-span-7 maha-card p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Notification Language &amp; Personalization
                </h2>
                <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                  Changing Notification Language NEVER alters the rest of the App UI language.
                </p>
              </div>
              <button
                type="button"
                onClick={() => triggerPersonalizedNotification('water', 'Hydration Reminder', {})}
                className="px-4 py-2 rounded-xl text-xs font-medium text-white shrink-0 cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                Test Notification Live
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'en' as NotificationLanguage, label: 'English', sample: 'Maha, please drink water!' },
                { id: 'te' as NotificationLanguage, label: 'తెలుగు (Telugu Script)', sample: 'మహా, నీళ్లు తాగు!' },
                { id: 'te-rom' as NotificationLanguage, label: 'Roman Telugu', sample: 'Maha, water thagu!' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateProfile({ notificationLanguage: opt.id })}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    profile.notificationLanguage === opt.id
                      ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)]'
                      : 'border-[var(--maha-border)] bg-[var(--maha-bg)]'
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.label}</p>
                  <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">{opt.sample}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="notif-name" className="block text-xs font-medium mb-1">
                  Name to call me in notifications
                </label>
                <input
                  id="notif-name"
                  type="text"
                  value={profile.notificationName}
                  onChange={(e) => updateProfile({ notificationName: e.target.value })}
                  placeholder="e.g. Maha"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                />
              </div>

              <div className="space-y-2.5 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.prefixAmma}
                    onChange={(e) => updatePreferences({ prefixAmma: e.target.checked })}
                    className="accent-[var(--deity-accent)]"
                  />
                  <span>Call me &ldquo;Amma&rdquo; (e.g. {notifName} Amma, water thagu!)</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.voiceNotifications}
                    onChange={(e) => updatePreferences({ voiceNotifications: e.target.checked })}
                    className="accent-[var(--deity-accent)]"
                  />
                  <span className="inline-flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Speak notifications aloud (Voice Reminder)</span>
                  </span>
                </label>
              </div>
            </div>

            {/* Live Formatted Previews */}
            <div className="p-4 rounded-xl deity-banner space-y-2 text-sm" data-testid="notification-preview-box">
              <div className="flex items-center gap-2.5 pb-1 border-b border-[var(--deity-accent-border)]">
                <img
                  src={activeDeityTheme.avatarArtwork}
                  alt={activeDeityTheme.deityName}
                  className="w-7 h-7 rounded-full object-cover border border-[var(--deity-gold)]"
                />
                <div>
                  <p className="text-xs font-bold text-[var(--deity-accent-strong)]">
                    {activeDeityTheme.notificationTitle}
                  </p>
                  <p className="text-[11px] text-[var(--maha-text-muted)]">
                    Day-Themed Live Preview (Isolated from App UI)
                  </p>
                </div>
              </div>
              <p><strong>Water:</strong> {waterPreview}</p>
              <p><strong>Medicine:</strong> {medPreview}</p>
              <p><strong>Devotional:</strong> {devoPreview}</p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2B: FAMILY CHEER SQUAD & SHAKTI ACHIEVEMENTS */}
      {tab === 'cheer' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!squadName.trim()) return;
                addCelebrationContact({
                  name: squadName.trim(),
                  relation: squadRel.trim() || 'Family',
                  phone: squadPhone.trim(),
                  email: squadEmail.trim() || undefined,
                  enabled: true,
                });
                setSquadName('');
                setSquadRel('');
                setSquadPhone('');
                setSquadEmail('');
              }}
              className="lg:col-span-5 maha-card p-5 space-y-3 h-fit"
            >
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-[var(--deity-accent)]" />
                <h2 className="font-display text-lg font-semibold">Add Cheer Squad Contact</h2>
              </div>
              <p className="text-xs text-[var(--maha-text-muted)]">
                Choose loved ones to receive joyful 1-tap milestone alerts via WhatsApp, SMS, or Email.
              </p>
              <input
                type="text"
                required
                value={squadName}
                onChange={(e) => setSquadName(e.target.value)}
                placeholder="Name (e.g. Srinivas) *"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={squadRel}
                  onChange={(e) => setSquadRel(e.target.value)}
                  placeholder="Relationship"
                  className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
                />
                <input
                  type="tel"
                  value={squadPhone}
                  onChange={(e) => setSquadPhone(e.target.value)}
                  placeholder="+91 98480 12345"
                  className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs font-mono-num"
                />
              </div>
              <input
                type="email"
                value={squadEmail}
                onChange={(e) => setSquadEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--deity-active-pill)' }}
              >
                <Plus className="w-4 h-4" />
                <span>Add to Cheer Squad</span>
              </button>
            </form>

            <section className="lg:col-span-7 maha-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold">Saved Celebration Contacts</h2>
                <button
                  type="button"
                  onClick={() =>
                    openCelebration({
                      kind: 'milestone',
                      title: `${userData.achievements.totalPoints} Shakti Points Milestone!`,
                      subtitle: 'Celebrate your health, devotion, and home routines.',
                      totalPoints: userData.achievements.totalPoints,
                      milestonePoints: userData.achievements.totalPoints,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold maha-pill-btn-active cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Preview Celebration</span>
                </button>
              </div>
              {(userData.celebrationContacts ?? []).length === 0 ? (
                <p className="text-xs text-[var(--maha-text-muted)]">
                  No Cheer Squad contacts saved yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {userData.celebrationContacts.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {c.name}{' '}
                          <span className="text-xs font-normal text-[var(--maha-text-muted)]">
                            ({c.relation})
                          </span>
                        </p>
                        <p className="text-xs text-[var(--maha-text-muted)] truncate">
                          {c.phone} {c.email ? `· ${c.email}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={c.enabled}
                            onChange={(e) =>
                              updateCelebrationContact(c.id, { enabled: e.target.checked })
                            }
                            className="accent-[var(--deity-accent)]"
                          />
                          <span>{c.enabled ? 'ON' : 'OFF'}</span>
                        </label>
                        <button
                          type="button"
                          aria-label={`Delete ${c.name}`}
                          onClick={() => deleteCelebrationContact(c.id)}
                          className="p-1 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <ShaktiBadgesSection compact />
        </div>
      )}

      {/* TAB 3: AI COMPANION */}
      {tab === 'ai' && (
        <section className="max-w-2xl maha-card p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold">MAHA AI Companion</h2>
            <p className="text-xs text-[var(--maha-text-muted)] mt-1">
              Status:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                Ready for Chat, Medical Summaries &amp; Meal Nutrition
              </strong>
            </p>
          </div>

          <div className="space-y-4">
            <p className="text-sm text-[var(--maha-text-muted)] leading-relaxed">
              MAHA AI is automatically set up on the server so every family member can chat in English, Telugu, or Roman Telugu, analyze uploaded meal photos, and review medical reports without extra configuration.
            </p>

            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--maha-surface-alt)] text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.shareHealthWithAI}
                onChange={(e) => updatePreferences({ shareHealthWithAI: e.target.checked })}
                className="mt-0.5 accent-[var(--deity-accent)]"
              />
              <span>
                <strong>Personalized Health Context:</strong> Allow MAHA AI to reference my saved medicines, allergies, and wellness areas when answering questions.
              </span>
            </label>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={testingAI}
                onClick={() => void handleTestAI()}
                className="px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                {testingAI ? 'Checking Connection...' : 'Test AI Connection'}
              </button>
            </div>

            {aiStatus && (
              <div
                className={`p-3.5 rounded-xl text-xs flex items-start gap-2 ${
                  aiStatus.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiStatus.message}</span>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: PROFILE & LOCALE */}
      {tab === 'profile' && (
        <section className="max-w-2xl maha-card p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold">Profile &amp; Household Locale</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium mb-1">Full Name</label>
              <input
                id="prof-name"
                type="text"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-nick" className="block text-xs font-medium mb-1">Nickname</label>
              <input
                id="prof-nick"
                type="text"
                value={profile.nickname}
                onChange={(e) => updateProfile({ nickname: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-dob" className="block text-xs font-medium mb-1">
                Date of Birth {age !== null ? `(Age: ${age})` : ''}
              </label>
              <input
                id="prof-dob"
                type="date"
                value={profile.dateOfBirth}
                onChange={(e) => updateProfile({ dateOfBirth: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-city" className="block text-xs font-medium mb-1">Weather City</label>
              <input
                id="prof-city"
                type="text"
                value={prefs.weatherCity}
                onChange={(e) => updatePreferences({ weatherCity: e.target.value })}
                placeholder="Hyderabad"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-diet" className="block text-xs font-medium mb-1">Dietary Preference</label>
              <select
                id="prof-diet"
                value={profile.dietaryPreference}
                onChange={(e) => updateProfile({ dietaryPreference: e.target.value as typeof profile.dietaryPreference })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="satvik">Satvik</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non-vegetarian">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>
            <div>
              <label htmlFor="prof-allergies" className="block text-xs font-medium mb-1">Allergies (comma-separated)</label>
              <input
                id="prof-allergies"
                type="text"
                value={profile.allergies.join(', ')}
                onChange={(e) =>
                  updateProfile({
                    allergies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: PRIVACY, CLOUD SYNC, PWA & DATA DELETION */}
      {tab === 'privacy' && (
        <div className="max-w-2xl space-y-5">
          <section className="maha-card p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Privacy &amp; AI Health Consent</h2>
            <label className="flex items-start gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.shareHealthWithAI}
                onChange={(e) => updatePreferences({ shareHealthWithAI: e.target.checked })}
                className="mt-1 accent-[var(--deity-accent)]"
              />
              <span>
                Allow MAHA AI to reference my saved medicines, allergies, and wellness areas during chat.
              </span>
            </label>
          </section>

          <section className="maha-card p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">PWA Installation &amp; Firebase Spark Plan Sync</h2>
            <p className="text-xs text-[var(--maha-text-muted)] leading-relaxed">
              Cloud Status:{' '}
              <strong>
                {isCloudUser
                  ? 'Connected to Firebase Auth & Cloud Firestore (No-Cost Spark Plan)'
                  : firebaseStatus.configured
                    ? 'Demo Session (Sign in with Email or Google on the Welcome screen to sync with Cloud Firestore)'
                    : 'Firebase Spark Plan Ready (Auth + Cloud Firestore + FCM Web Push)'}
              </strong>
            </p>
            <p className="text-xs text-[var(--maha-text-muted)] leading-relaxed">
              <strong>Zero-Cost Spark Storage:</strong> Photos are client-side compressed into Firestore; PDFs &amp; medical documents stay privately in your browser’s IndexedDB vault (<code className="font-mono-num">maha_documents_db</code>).
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--maha-border)] text-xs font-medium cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export All My Data (JSON)</span>
              </button>

              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--deity-accent)' }}
                >
                  <Download className="w-4 h-4" />
                  <span>Install MAHA as App</span>
                </button>
              )}
              {!isInstalled && isIOS && (
                <span className="text-xs text-[var(--maha-text-muted)] self-center">
                  On iOS Safari: tap Share → Add to Home Screen.
                </span>
              )}
            </div>
          </section>

          <section className="maha-card p-6 space-y-3 border-rose-200 dark:border-rose-900">
            <h2 className="font-display text-lg font-semibold text-rose-700 dark:text-rose-400">
              Delete Account &amp; Clear Local Data
            </h2>
            <p className="text-xs text-[var(--maha-text-muted)]">
              Type <code className="font-mono-num font-semibold">DELETE</code> below to permanently remove your profile and private logs from this device.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={confirmDelete}
                onChange={(e) => setConfirmDelete(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <button
                type="button"
                disabled={confirmDelete !== 'DELETE'}
                onClick={deleteAccount}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Permanently</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
