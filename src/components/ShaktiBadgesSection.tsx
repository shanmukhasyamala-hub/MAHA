import React from 'react';
import { Award, CheckCircle2, Share2, Sparkles } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { getTodayISO } from '../utils/healthLogic';
import {
  ALL_SHAKTI_BADGE_IDS,
  getBadgeProgress,
  SHAKTI_BADGES,
  SHAKTI_MILESTONES,
} from '../utils/shaktiEngine';

interface ShaktiBadgesSectionProps {
  compact?: boolean;
}

export const ShaktiBadgesSection: React.FC<ShaktiBadgesSectionProps> = ({ compact = false }) => {
  const { userData, ui, toggleShareableBadge, openCelebration } = useMaha();
  if (!userData) return null;

  const ach = userData.achievements;
  const today = getTodayISO();
  const earnedToday = ach.dailyHistory?.[today] ?? 0;
  const nextMilestone =
    SHAKTI_MILESTONES.find((m) => m > ach.totalPoints) ?? SHAKTI_MILESTONES[SHAKTI_MILESTONES.length - 1];
  const milestonePct = Math.min(100, Math.round((ach.totalPoints / nextMilestone) * 100));
  const shareableSet = new Set(ach.shareableBadges ?? ALL_SHAKTI_BADGE_IDS);

  const unlockedCount = SHAKTI_BADGES.filter((b) => getBadgeProgress(b.id, userData).unlocked).length;

  return (
    <section className="space-y-4">
      {/* Shakti Points Overview Card */}
      <div className="maha-card-gold p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0"
              style={{ backgroundColor: 'var(--deity-active-pill)' }}
            >
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--deity-accent-strong)]">
                {ui.common.shaktiPoints}
              </p>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <span className="font-display text-2xl sm:text-3xl font-bold font-mono-num text-[var(--maha-text)]">
                  {ach.totalPoints.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  +{earnedToday} today &bull; {unlockedCount}/{SHAKTI_BADGES.length} badges
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              openCelebration({
                kind: 'milestone',
                title: `${ach.totalPoints} Shakti Points Strong!`,
                subtitle: `Consistency in devotion, health, and family care.`,
                totalPoints: ach.totalPoints,
                milestonePoints: ach.totalPoints,
              })
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold maha-pill-btn-active cursor-pointer shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Celebrate with Cheer Squad</span>
          </button>
        </div>

        {/* Next Milestone Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--maha-text-muted)]">
            <span>Progress to next Shakti Milestone</span>
            <span className="font-mono-num font-bold text-[var(--maha-text)]">
              {ach.totalPoints} / {nextMilestone} Shakti
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${milestonePct}%`, backgroundColor: 'var(--deity-active-pill)' }}
            />
          </div>
        </div>

        {!compact && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
            <div className="p-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)]">
              <p className="text-[11px] text-[var(--maha-text-muted)]">Morning Pooja</p>
              <p className="font-bold text-[var(--deity-accent-strong)]">+20 Shakti</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)]">
              <p className="text-[11px] text-[var(--maha-text-muted)]">Medicine Taken</p>
              <p className="font-bold text-[var(--deity-accent-strong)]">+15 Shakti</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)]">
              <p className="text-[11px] text-[var(--maha-text-muted)]">8/8 Water Goal</p>
              <p className="font-bold text-[var(--deity-accent-strong)]">+20 Shakti</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)]">
              <p className="text-[11px] text-[var(--maha-text-muted)]">Walk / Yoga</p>
              <p className="font-bold text-[var(--deity-accent-strong)]">+25 Shakti</p>
            </div>
          </div>
        )}
      </div>

      {/* 6 Traditional Milestone Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SHAKTI_BADGES.map((badge) => {
          const prog = getBadgeProgress(badge.id, userData);
          const isShareable = shareableSet.has(badge.id);

          return (
            <article
              key={badge.id}
              className={`p-4 rounded-2xl border-2 flex flex-col justify-between gap-3 transition-all ${
                prog.unlocked
                  ? 'maha-card-gold'
                  : 'bg-[var(--maha-surface)] border-[var(--maha-border)]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-[var(--deity-accent-soft)] border border-[var(--deity-accent-border)] flex items-center justify-center text-xl shrink-0">
                      {badge.symbol}
                    </span>
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold leading-snug">
                        {badge.name}
                      </h3>
                      <p className="text-[11px] font-medium text-[var(--deity-accent-strong)]">
                        {badge.teluguName}
                      </p>
                    </div>
                  </div>
                  {prog.unlocked ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Unlocked</span>
                    </span>
                  ) : (
                    <Award className="w-4 h-4 text-[var(--maha-text-muted)] shrink-0 mt-0.5" />
                  )}
                </div>

                <p className="text-xs text-[var(--maha-text-muted)] mt-2.5 leading-relaxed">
                  {badge.description}
                </p>

                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--maha-text-muted)]">{badge.requirementLabel}</span>
                    <span className="font-mono-num font-bold text-[var(--maha-text)]">
                      {prog.current.toLocaleString('en-IN')} / {prog.target.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--maha-surface-alt)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${prog.percent}%`,
                        backgroundColor: prog.unlocked ? '#16a34a' : 'var(--deity-active-pill)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[var(--maha-border)] flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--maha-text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isShareable}
                    onChange={() => toggleShareableBadge(badge.id)}
                    className="accent-[var(--deity-accent)]"
                  />
                  <span>Cheer Squad alert</span>
                </label>

                {prog.unlocked && (
                  <button
                    type="button"
                    onClick={() =>
                      openCelebration({
                        kind: 'badge',
                        title: `${badge.name} Badge Unlocked!`,
                        subtitle: badge.description,
                        totalPoints: ach.totalPoints,
                        badgeId: badge.id,
                        badgeName: badge.name,
                        badgeSymbol: badge.symbol,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold maha-pill-btn-active cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>Celebrate</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
