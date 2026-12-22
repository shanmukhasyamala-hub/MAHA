import React, { useState } from 'react';
import { Mic, Sparkles, X } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { getTodayISO } from '../utils/healthLogic';
import { buildAddressee } from '../utils/notificationEngine';

/**
 * Floating bottom-right MAHA AI Companion widget.
 * - Desktop (`sm+`): Full ornate day-themed companion card (collapsible to compact pill).
 * - Mobile (`< sm`): Compact floating "MAHA AI" button with mini deity avatar + sparkle icon,
 *   stacked cleanly above the bottom-right `+` quick-action button without overlapping navigation.
 */
export const FloatingCompanionBubble: React.FC = () => {
  const {
    userData,
    activeDeityTheme,
    activeModule,
    setActiveModule,
    logWaterGlass,
    triggerPersonalizedNotification,
    pushToast,
  } = useMaha();

  const [collapsed, setCollapsed] = useState(false);

  if (!userData || activeModule === 'ai') return null;

  const today = getTodayISO();
  const waterGlasses = userData.dailySummaries[today]?.waterGlasses ?? 0;
  const waterGoal = userData.profile.preferences.dailyWaterGoal || 8;
  const nextGlass = Math.min(waterGoal, waterGlasses + 1);
  const notifLang = userData.profile.notificationLanguage;
  const notifName =
    userData.profile.notificationName ||
    userData.profile.nickname ||
    userData.profile.name ||
    'Maha';
  const prefixAmma = userData.profile.preferences.prefixAmma;
  const addressee = buildAddressee(notifName, prefixAmma, notifLang);

  const ordinal = (n: number) => {
    if (n === 1) return '1st';
    if (n === 2) return '2nd';
    if (n === 3) return '3rd';
    return `${n}th`;
  };

  const bubblePrompt =
    notifLang === 'te'
      ? `"${addressee}, నీళ్లు తాగు! 💧 (${ordinal(nextGlass)} గ్లాసు సమయం)"`
      : notifLang === 'te-rom'
        ? `"${notifName}, water thagu! 💧 (Time for your ${ordinal(nextGlass)} glass${prefixAmma ? ', Amma' : ''})"`
        : `"${addressee}, please drink water! 💧 (Time for your ${ordinal(nextGlass)} glass)"`;

  return (
    <>
      {/* MOBILE FLOATING "MAHA AI" BUTTON — stacked cleanly above bottom-right + button */}
      <button
        type="button"
        data-testid="mobile-maha-ai-fab"
        aria-label="Open MAHA AI Companion"
        onClick={() => setActiveModule('ai')}
        className="sm:hidden fixed bottom-[132px] right-4 z-40 inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full maha-card cursor-pointer transition-transform active:scale-95"
        style={{
          boxShadow: `0 0 18px var(--deity-glow), 0 4px 0 rgba(18, 9, 10, 0.34), 0 8px 20px rgba(0, 0, 0, 0.25)`,
        }}
      >
        <span
          className="rounded-full p-0.5 shrink-0"
          style={{
            background: `linear-gradient(135deg, var(--deity-gold), var(--deity-active-pill))`,
          }}
        >
          <img
            src={activeDeityTheme.avatarArtwork}
            alt={activeDeityTheme.deityName}
            className="w-8 h-8 rounded-full object-cover bg-white"
          />
        </span>
        <span className="text-xs font-extrabold tracking-wide text-[var(--maha-text)] inline-flex items-center gap-1 whitespace-nowrap">
          <Sparkles className="w-3.5 h-3.5 text-[var(--deity-accent)]" />
          <span>MAHA AI</span>
        </span>
      </button>

      {/* DESKTOP FLOATING COMPANION — collapsed pill or full card */}
      {collapsed ? (
        <button
          type="button"
          data-testid="desktop-maha-ai-pill"
          aria-label="Open MAHA AI Companion"
          onClick={() => setCollapsed(false)}
          className="hidden sm:flex fixed bottom-[90px] right-5 z-40 items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full maha-card cursor-pointer transition-transform hover:scale-105"
          style={{ boxShadow: `0 0 18px var(--deity-glow), 0 4px 0 rgba(15,8,10,0.34)` }}
        >
          <img
            src={activeDeityTheme.avatarArtwork}
            alt={activeDeityTheme.deityName}
            className="w-9 h-9 rounded-full object-cover border-2 border-[var(--deity-gold)]"
          />
          <span className="text-xs font-bold text-[var(--maha-text)] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[var(--deity-accent)]" />
            <span>MAHA AI</span>
          </span>
        </button>
      ) : (
        <aside
          aria-label="MAHA AI Companion Bubble"
          className="hidden sm:block fixed bottom-[90px] right-5 z-40 w-[306px] maha-card p-3.5 animate-in fade-in"
          style={{
            boxShadow: `0 0 22px var(--deity-glow), 0 5px 0 rgba(18, 9, 10, 0.35), 0 12px 28px rgba(0, 0, 0, 0.28)`,
          }}
        >
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => setActiveModule('ai')}
              title="Open MAHA AI Chat"
              className="relative shrink-0 rounded-full p-0.5 cursor-pointer"
              style={{
                background: `linear-gradient(135deg, var(--deity-gold), var(--deity-active-pill))`,
                boxShadow: `0 0 14px var(--deity-glow)`,
              }}
            >
              <img
                src={activeDeityTheme.avatarArtwork}
                alt={activeDeityTheme.deityName}
                className="w-11 h-11 rounded-full object-cover bg-white"
              />
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModule('ai')}
                  className="text-xs font-extrabold tracking-wide text-[var(--maha-text)] hover:text-[var(--deity-accent)] cursor-pointer"
                >
                  MAHA AI
                </button>
                <button
                  type="button"
                  aria-label="Minimize MAHA AI bubble"
                  onClick={() => setCollapsed(true)}
                  className="p-0.5 rounded-md text-[var(--maha-text-muted)] hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs font-medium text-[var(--maha-text)] leading-snug mt-0.5">
                {bubblePrompt}
              </p>

              <div className="mt-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    logWaterGlass(1);
                    pushToast(
                      activeDeityTheme.notificationTitle,
                      `Great job ${addressee}! Logged ${Math.min(waterGoal, waterGlasses + 1)} / ${waterGoal} glasses today.`,
                      'success',
                      activeDeityTheme.avatarArtwork
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] hover:bg-[var(--deity-accent-soft)] text-[var(--maha-text)] cursor-pointer whitespace-nowrap"
                >
                  I drank water
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerPersonalizedNotification('water', activeDeityTheme.notificationTitle, {
                      targetGlasses: waterGoal,
                    });
                    setCollapsed(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] hover:bg-[var(--deity-accent-soft)] text-[var(--maha-text)] cursor-pointer"
                >
                  Snooze
                </button>
                <button
                  type="button"
                  aria-label="Speak to MAHA AI"
                  onClick={() => setActiveModule('ai')}
                  className="p-1.5 rounded-lg bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] hover:bg-[var(--deity-accent-soft)] text-[var(--maha-text)] cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}
    </>
  );
};
