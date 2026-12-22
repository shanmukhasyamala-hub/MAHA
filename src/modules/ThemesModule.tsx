import React from 'react';
import { Check, Sparkles, Sun, Moon } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { DayOfWeekIndex } from '../types/maha';
import { DEITY_THEMES, DEITY_WEEK_ORDER } from '../utils/deityThemes';

export const ThemesModule: React.FC = () => {
  const { userData, activeDeityTheme, updatePreferences, pushToast } = useMaha();
  if (!userData) return null;

  const prefs = userData.profile.preferences;

  const handleSelectDay = (dayIdx: DayOfWeekIndex) => {
    const theme = DEITY_THEMES[dayIdx];
    updatePreferences({
      autoDeityTheme: false,
      manualDeityDay: dayIdx,
    });
    pushToast(
      theme.notificationTitle,
      `${theme.englishDay} (${theme.teluguDay}) — ${theme.deityName} Theme applied.`,
      'accent',
      theme.avatarArtwork
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Control Card */}
      <section className="maha-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--deity-accent)]">
            <Sparkles className="w-4 h-4" />
            <span>7-Day Automatic Devotional Theme Cycle</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[var(--maha-text)] mt-1">
            Weekly Deity Themes (Monday – Sunday)
          </h2>
          <p className="text-sm text-[var(--maha-text-muted)] mt-1">
            MAHA automatically switches the entire sanctuary colorway, ornate toran banner, pooja checklist, notifications, and AI Companion avatar each morning. Tap any day below to preview or lock it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.autoDeityTheme}
              onChange={(e) => updatePreferences({ autoDeityTheme: e.target.checked })}
              className="w-4 h-4 accent-[var(--deity-accent)]"
            />
            <span>Auto-Switch by Today&rsquo;s Day</span>
          </label>

          <button
            type="button"
            onClick={() => updatePreferences({ darkMode: !prefs.darkMode })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl maha-pill-btn text-xs font-semibold cursor-pointer"
          >
            {prefs.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{prefs.darkMode ? 'Light Sanctuary' : 'Evening Dark'}</span>
          </button>
        </div>
      </section>

      {/* 7-Day Visual Showcase Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {DEITY_WEEK_ORDER.map((dayIdx) => {
          const th = DEITY_THEMES[dayIdx];
          const isActive = activeDeityTheme.dayIndex === dayIdx;
          return (
            <button
              key={dayIdx}
              type="button"
              onClick={() => handleSelectDay(dayIdx)}
              className={`group text-left rounded-2xl overflow-hidden transition-transform hover:-translate-y-1 cursor-pointer ${
                isActive ? 'maha-card-gold ring-2 ring-[#F4CE72]' : 'maha-card'
              }`}
            >
              {/* Rich Theme Banner Preview Header */}
              <div
                className="relative p-4 flex items-center gap-3.5"
                style={{
                  background: `linear-gradient(135deg, ${th.light.heroFrom} 0%, ${th.light.canvasTo} 100%)`,
                }}
              >
                <img
                  src={th.avatarArtwork}
                  alt={th.deityName}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#F4CE72] shadow-md shrink-0"
                />
                <div className="min-w-0 text-white">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/30 text-[#FFE4A0]">
                    {th.englishDay} &bull; {th.teluguDay}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#FFF7E2] mt-1 leading-tight">
                    {th.deityName}
                  </h3>
                  <p className="text-xs text-[#F9DF9F] truncate">{th.deityTelugu}</p>
                </div>
                {isActive && (
                  <span className="absolute top-3 right-3 w-6 h-6 rounded-full bg-[#F4CE72] text-[#3A1E05] flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-2.5 bg-[var(--maha-surface)]">
                <p className="text-xs font-bold text-[var(--maha-text)]">
                  {th.greeting} &bull; {th.teluguDayScript}
                </p>
                <p className="text-xs text-[var(--maha-text-muted)] line-clamp-2 leading-relaxed">
                  {th.blessingQuote}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--maha-border)]">
                  <div className="flex items-center gap-1.5">
                    {[th.light.navBg, th.light.canvasTo, th.light.activePill, th.light.goldAccent].map((hex, i) => (
                      <span
                        key={i}
                        className="w-4 h-4 rounded-full border border-black/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span
                    className="text-xs font-bold"
                    style={{ color: isActive ? th.light.accent : 'var(--maha-text-muted)' }}
                  >
                    {isActive ? 'Active Theme' : 'Preview →'}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
