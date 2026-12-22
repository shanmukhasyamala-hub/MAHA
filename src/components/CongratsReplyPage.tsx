import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, Send, Sparkles } from 'lucide-react';
import { applyThemeToDocument, DEITY_THEMES } from '../utils/deityThemes';
import {
  formatIncomingWishNotification,
  parseDayThemeKey,
  resolveDayThemeKey,
} from '../utils/celebrationEmail';
import { submitPublicCongratsWish } from '../services/firebaseClient';
import type { NotificationLanguage } from '../types/maha';

function parseNotificationLang(raw: string | null): NotificationLanguage {
  if (raw === 'en' || raw === 'te' || raw === 'te-rom') return raw;
  return 'te-rom';
}

/**
 * Public, no-login family congratulations page (`/congrats`).
 * Styled in the milestone's day-specific deity theme so family members can tap
 * the email CTA button and send live congratulations + voice wishes straight into MAHA.
 */
export const CongratsReplyPage: React.FC = () => {
  const params = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const uid = params.get('uid') || '';
  const celebrationId = params.get('celebrationId') || '';
  const initialSender = params.get('from') || '';
  const memberName = params.get('member')?.trim() || 'Amma';
  const milestoneTitle = params.get('milestone') || 'Shakti Points Milestone';
  const points = Number(params.get('points')) || 0;
  const notificationLang = parseNotificationLang(params.get('lang'));
  const dayIndex = parseDayThemeKey(params.get('day'));
  const dayTheme = DEITY_THEMES[dayIndex];
  const dayThemeKey = resolveDayThemeKey(dayIndex);

  const [senderName, setSenderName] = useState(initialSender);
  const [optionalMessage, setOptionalMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    applyThemeToDocument(dayTheme, false);
  }, [dayTheme]);

  const liveVoicePreview = useMemo(
    () =>
      formatIncomingWishNotification({
        senderName: senderName.trim() || 'Family',
        optionalMessage,
        language: notificationLang,
      }),
    [senderName, optionalMessage, notificationLang]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!senderName.trim()) {
      setError('Please enter your name so they know who sent the congratulations.');
      return;
    }

    setSubmitting(true);
    const res = await submitPublicCongratsWish(uid, {
      senderName: senderName.trim(),
      optionalMessage: optionalMessage.trim(),
      milestoneTitle,
      dayThemeKey,
      celebrationId,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    // Wake the owner's phone/browser via background Web Push even when MAHA is closed
    if (uid && !res.localOnly) {
      fetch('/api/send-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: uid,
          title: `${dayTheme.notificationTitle} · Family Wishes`,
          body: liveVoicePreview,
          icon: dayTheme.avatarArtwork || '/pwa-192x192.png',
          url: '/',
        }),
      }).catch((pushErr) => {
        console.warn('[MAHA /congrats] Background push notification trigger skipped:', pushErr);
      });
    }

    setSubmitted(true);
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-8 sm:py-12"
      style={{
        background: `linear-gradient(155deg, ${dayTheme.light.heroFrom} 0%, ${dayTheme.light.heroTo} 52%, ${dayTheme.light.canvasTo} 100%)`,
      }}
    >
      <main className="w-full max-w-lg maha-card-gold overflow-hidden shadow-2xl">
        {/* Day-Themed Festive Header */}
        <header
          className="px-6 py-7 text-center text-white relative"
          style={{
            background: `linear-gradient(135deg, ${dayTheme.light.heroFrom} 0%, ${dayTheme.light.heroTo} 100%)`,
          }}
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-[#F4CE72]/55 text-[#FFE6A3] text-[11px] font-bold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {dayTheme.englishDay} &bull; {dayTheme.teluguDay} &bull; {dayTheme.deityName}
            </span>
          </div>

          <div className="mt-4 flex justify-center">
            <div
              className="p-1 rounded-full"
              style={{
                background: 'linear-gradient(135deg, #F5D27B, #C8902E)',
                boxShadow: `0 0 24px ${dayTheme.light.glowColor}`,
              }}
            >
              <img
                src={dayTheme.avatarArtwork}
                alt={dayTheme.deityName}
                className="w-20 h-20 rounded-full object-cover bg-white"
              />
            </div>
          </div>

          <p className="mt-3 text-xs font-semibold text-[#FFE6A3]">{dayTheme.greeting}</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold leading-snug text-white">
            Congratulate {memberName}!
          </h1>
          <p className="mt-1.5 text-sm text-white/90">
            Achieved <strong className="text-[#FFE6A3]">{milestoneTitle}</strong>
            {points > 0 ? ` · ${points} Shakti Points ✨` : ''}
          </p>
        </header>

        {/* Body */}
        <div className="p-6 sm:p-7 bg-[var(--maha-surface)]">
          {submitted ? (
            <div className="text-center space-y-4 py-3" data-testid="congrats-success">
              <div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center bg-emerald-100 text-emerald-700 border-2 border-emerald-300">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[var(--maha-text)]">
                Your Wishes Were Sent!
              </h2>
              <p className="text-sm text-[var(--maha-text-muted)] leading-relaxed">
                MAHA will warmly notify and read your congratulations aloud to{' '}
                <strong className="text-[var(--maha-text)]">{memberName}</strong>:
              </p>
              <div className="p-4 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--deity-accent-border)] text-sm font-semibold text-[var(--deity-accent-strong)]">
                &ldquo;{liveVoicePreview}&rdquo;
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setOptionalMessage('');
                    setSubmitted(false);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-[var(--maha-border)] hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                >
                  Send Another Wish
                </button>
                <a
                  href="/"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: dayTheme.light.activePill }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Open MAHA</span>
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] flex items-start gap-2.5">
                <Heart
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: dayTheme.light.accent }}
                />
                <p className="text-xs text-[var(--maha-text-muted)] leading-relaxed">
                  Send a joyful note back! {memberName}&apos;s MAHA companion will announce your
                  congratulations live with a voice notification.
                </p>
              </div>

              <div>
                <label
                  htmlFor="congrats-sender-name"
                  className="block text-xs font-bold text-[var(--maha-text)] mb-1.5"
                >
                  Your Name *
                </label>
                <input
                  id="congrats-sender-name"
                  type="text"
                  required
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="e.g. Chintalli, Srinivas, Divya"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm text-[var(--maha-text)] focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="congrats-optional-msg"
                  className="block text-xs font-bold text-[var(--maha-text)] mb-1.5"
                >
                  Personal Message (Optional)
                </label>
                <textarea
                  id="congrats-optional-msg"
                  rows={3}
                  maxLength={280}
                  value={optionalMessage}
                  onChange={(e) => setOptionalMessage(e.target.value)}
                  placeholder="So proud of you Amma! Keep shining every day!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm text-[var(--maha-text)] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
                />
              </div>

              <div className="p-3 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs text-[var(--maha-text-muted)]">
                <span className="font-bold text-[var(--maha-text)]">Live voice preview: </span>
                <span>&ldquo;{liveVoicePreview}&rdquo;</span>
              </div>

              {error && (
                <p className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60 transition-transform active:scale-[0.99]"
                style={{ backgroundColor: dayTheme.light.activePill }}
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Sending Wishes...' : 'Send Congratulations'}</span>
              </button>

              <p className="text-[11px] text-center text-[var(--maha-text-muted)]">
                MAHA &bull; అమ్మ తోడుగా (Amma Thoduga) &bull; No sign-in required
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
