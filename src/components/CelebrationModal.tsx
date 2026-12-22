import React, { useEffect, useState } from 'react';
import {
  Mail,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { buildCheerShareLinks, formatCheerSquadMessage } from '../utils/shaktiEngine';
import {
  buildEmailThemePayload,
  resolveDayThemeKey,
  sendAutomaticCelebrationEmails,
} from '../utils/celebrationEmail';
import { getProfileDisplayName } from '../utils/notificationEngine';

export const CelebrationModal: React.FC = () => {
  const {
    userData,
    activeDeityTheme,
    activeCelebration,
    dismissCelebration,
    setActiveModule,
    pushToast,
  } = useMaha();

  const [customMessage, setCustomMessage] = useState('');
  const [sendingResend, setSendingResend] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!activeCelebration || !userData) return;
    setResendFeedback(null);
    const { profile } = userData;
    const displayName = getProfileDisplayName(profile);
    const msg = formatCheerSquadMessage({
      language: profile.notificationLanguage,
      name: displayName,
      prefixAmma: profile.preferences.prefixAmma,
      achievement: activeCelebration.title,
      badgeName: activeCelebration.badgeName,
      totalPoints: activeCelebration.totalPoints,
    });
    setCustomMessage(msg);
  }, [activeCelebration, userData]);

  if (!activeCelebration || !userData) return null;

  const displayName = getProfileDisplayName(userData.profile);
  const enabledSquad = (userData.celebrationContacts ?? []).filter((c) => c.enabled);
  const enabledWithEmails = enabledSquad.filter((c) => Boolean(c.email?.trim()));
  const subject = `Celebrate with ${displayName} on MAHA!`;

  const handleSendResendEmails = async () => {
    setSendingResend(true);
    setResendFeedback(null);
    const res = await sendAutomaticCelebrationEmails({
      userId: userData.profile.uid,
      contacts: userData.celebrationContacts ?? [],
      memberName: displayName,
      milestoneTitle: activeCelebration.badgeName || activeCelebration.title,
      points: activeCelebration.totalPoints,
      dayThemeKey: resolveDayThemeKey(activeDeityTheme.dayIndex),
      notificationLanguage: userData.profile.notificationLanguage,
      cheerDocId: `cheer_${Date.now()}`,
      replyTo: userData.profile.email || undefined,
      theme: buildEmailThemePayload(activeDeityTheme, userData.profile.preferences.darkMode),
    });
    setSendingResend(false);
    if (res.sentCount > 0) {
      const partialNote =
        res.failed.length > 0 ? ` (${res.failed.length} could not be delivered.)` : '';
      const msg = `Theme-matched celebration email sent to ${res.sentCount} of ${res.total} cheer contact${res.total > 1 ? 's' : ''}!${partialNote}`;
      setResendFeedback({ ok: true, text: msg });
      pushToast('Celebration Email Sent ✉️', msg, 'success', activeDeityTheme.avatarArtwork);
    } else {
      setResendFeedback({
        ok: false,
        text:
          res.error ||
          'Add GMAIL_USER and GMAIL_APP_PASSWORD in Vercel environment variables to enable automatic celebration emails.',
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shakti Celebration"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-lg maha-card-gold overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        {/* Festive Day-Themed Header */}
        <div
          className="px-6 py-5 text-white relative"
          style={{ backgroundColor: 'var(--deity-nav-bg)' }}
        >
          <button
            type="button"
            aria-label="Close celebration modal"
            onClick={dismissCelebration}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="relative shrink-0">
              <img
                src={activeDeityTheme.avatarArtwork}
                alt={activeDeityTheme.deityName}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#F4CE72] shadow-md"
              />
              {activeCelebration.badgeSymbol && (
                <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FFF7E2] border-2 border-[#C78F2A] flex items-center justify-center text-sm shadow">
                  {activeCelebration.badgeSymbol}
                </span>
              )}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFE29A] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {activeDeityTheme.greeting} &bull; {activeCelebration.totalPoints} Shakti Points
                </span>
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold mt-0.5 leading-snug">
                {activeCelebration.title}
              </h2>
              <p className="text-xs text-white/85 mt-0.5">{activeCelebration.subtitle}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="cheer-msg-input" className="text-xs font-bold text-[var(--maha-text)]">
                Message for Family Cheer Squad
              </label>
              <span className="text-[11px] font-semibold text-[var(--deity-accent)]">
                Notification Lang:{' '}
                {userData.profile.notificationLanguage === 'te'
                  ? 'తెలుగు'
                  : userData.profile.notificationLanguage === 'te-rom'
                    ? 'Roman Telugu'
                    : 'English'}
              </span>
            </div>
            <textarea
              id="cheer-msg-input"
              rows={3}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
            />
          </div>

          {/* 1-Tap Share Buttons for Each Enabled Cheer Squad Contact */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--maha-text-muted)] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[var(--deity-accent)]" />
                <span>Share with Cheer Squad ({enabledSquad.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  dismissCelebration();
                  setActiveModule('family');
                }}
                className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
              >
                Manage Squad
              </button>
            </div>

            {enabledSquad.length === 0 ? (
              <div className="p-4 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] text-center space-y-2">
                <p className="text-xs text-[var(--maha-text-muted)]">
                  No Cheer Squad loved ones are enabled yet. Add your husband, kids, or best friend in Family Connect to celebrate wins together!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    dismissCelebration();
                    setActiveModule('family');
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold maha-pill-btn-active cursor-pointer"
                >
                  Set Up Family Cheer Squad
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {enabledSquad.map((contact) => {
                  const links = buildCheerShareLinks(contact, subject, customMessage);
                  return (
                    <div
                      key={contact.id}
                      className="p-3 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{contact.name}</p>
                        <p className="text-[11px] text-[var(--maha-text-muted)] truncate">
                          {contact.relation}
                          {contact.phone ? ` · ${contact.phone}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {links.whatsappUrl && (
                          <a
                            href={links.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        {links.smsUrl && (
                          <a
                            href={links.smsUrl}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] hover:bg-[var(--maha-surface-alt)] text-[11px] font-bold text-[var(--maha-text)]"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[var(--deity-accent)]" />
                            <span>SMS</span>
                          </a>
                        )}
                        {links.emailUrl && (
                          <a
                            href={links.emailUrl}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] hover:bg-[var(--maha-surface-alt)] text-[11px] font-bold text-[var(--maha-text)]"
                          >
                            <Mail className="w-3.5 h-3.5 text-[var(--deity-accent)]" />
                            <span>Email</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {enabledWithEmails.length > 0 && (
              <div className="pt-1 space-y-2">
                <button
                  type="button"
                  disabled={sendingResend}
                  onClick={() => void handleSendResendEmails()}
                  className="w-full py-2.5 px-3.5 rounded-xl text-xs font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--deity-active-pill)' }}
                >
                  <Mail className="w-4 h-4" />
                  <span>
                    {sendingResend
                      ? 'Sending Theme-Matched Email...'
                      : `Send Theme-Matched Email to ${enabledWithEmails.length} Loved One${enabledWithEmails.length > 1 ? 's' : ''}`}
                  </span>
                </button>
                {resendFeedback && (
                  <p
                    className={`text-[11px] font-medium px-3 py-2 rounded-lg ${
                      resendFeedback.ok
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {resendFeedback.text}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-[var(--maha-surface-alt)] flex items-start gap-2 text-[11px] text-[var(--maha-text-muted)]">
            <ShieldCheck className="w-4 h-4 text-[var(--deity-accent)] shrink-0 mt-0.5" />
            <span>
              Only this cheerful milestone message is shared when you tap send. Private medical reports, medicine dosages, and diary entries are never shared.
            </span>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={dismissCelebration}
              className="px-5 py-2 rounded-xl text-xs font-bold maha-pill-btn-active cursor-pointer"
            >
              Keep Shining ✨
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
