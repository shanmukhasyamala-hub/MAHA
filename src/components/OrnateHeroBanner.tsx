import React from 'react';
import { Flame } from 'lucide-react';
import { useMaha } from '../context/MahaContext';

/**
 * Full-width Marigold & Mango-Leaf Toran Garland with hanging temple brass bells.
 * Matches all 7 attached reference screenshots seamlessly across any viewport width.
 */
const ToranGarland: React.FC<{ isSunday?: boolean }> = ({ isSunday = false }) => {
  // 10 scalloped marigold swags spanning 1440px viewBox
  const swags = Array.from({ length: 10 }, (_, idx) => idx);
  return (
    <div className="absolute top-0 left-0 right-0 pointer-events-none select-none overflow-hidden z-10">
      <svg
        viewBox="0 0 1440 128"
        preserveAspectRatio="xMidYMin slice"
        className="w-full h-[64px] sm:h-[88px] lg:h-[104px] block"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="marigoldOrange" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFD15C" />
            <stop offset="50%" stopColor="#FF8C1A" />
            <stop offset="100%" stopColor="#C84B00" />
          </radialGradient>
          <radialGradient id="marigoldYellow" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFF08A" />
            <stop offset="55%" stopColor="#FFB81C" />
            <stop offset="100%" stopColor="#D67600" />
          </radialGradient>
          <linearGradient id="mangoLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4CAF50" />
            <stop offset="60%" stopColor="#2E7D32" />
            <stop offset="100%" stopColor="#1B4D20" />
          </linearGradient>
          <linearGradient id="brassBell" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9E6E1C" />
            <stop offset="40%" stopColor="#F8DC81" />
            <stop offset="70%" stopColor="#D49B2A" />
            <stop offset="100%" stopColor="#7C510F" />
          </linearGradient>
          <filter id="toranShadow" x="-10%" y="-10%" width="120%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#1A0A04" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Top Gold Thread */}
        <rect x="0" y="0" width="1440" height="4" fill="#D9A441" opacity="0.85" />

        {/* Hanging Side Vertical Marigold Strands + Temple Brass Bells (Left) */}
        <g filter="url(#toranShadow)">
          {[
            { x: 18, len: 108, bell: true },
            { x: 48, len: 74, bell: true },
            { x: 76, len: 48, bell: true },
            { x: 1422, len: 108, bell: true },
            { x: 1392, len: 74, bell: true },
            { x: 1364, len: 48, bell: true },
          ].map((strand, i) => (
            <g key={i}>
              <line x1={strand.x} y1="4" x2={strand.x} y2={strand.len} stroke="#D9A441" strokeWidth="1.6" />
              {Array.from({ length: Math.floor((strand.len - 18) / 14) }, (_, j) => (
                <circle
                  key={j}
                  cx={strand.x}
                  cy={14 + j * 14}
                  r="6"
                  fill={j % 2 === 0 ? 'url(#marigoldOrange)' : 'url(#marigoldYellow)'}
                />
              ))}
              {/* Temple Brass Bell */}
              <g transform={`translate(${strand.x}, ${strand.len})`}>
                <circle cx="0" cy="-2" r="2.5" fill="#F8DC81" />
                <path
                  d="M-5 0 C-7 5, -9 10, -11 14 L11 14 C9 10, 7 5, 5 0 Z"
                  fill="url(#brassBell)"
                  stroke="#6A420A"
                  strokeWidth="0.8"
                />
                <ellipse cx="0" cy="14" rx="11" ry="2.2" fill="#7C510F" />
                <circle cx="0" cy="16" r="2.5" fill="#F8DC81" />
              </g>
            </g>
          ))}
        </g>

        {/* Repeating Scalloped Marigold Swags & Mango Leaf Clusters */}
        <g filter="url(#toranShadow)">
          {swags.map((idx) => {
            const x0 = idx * 144;
            const xMid = x0 + 72;
            const x1 = x0 + 144;
            const beads = 11;
            return (
              <g key={idx}>
                {/* Mango leaf trio at left vertex */}
                <g transform={`translate(${x0}, 10)`}>
                  <path d="M0 0 C-9 10, -14 26, -10 38 C-3 28, 2 14, 0 0 Z" fill="url(#mangoLeaf)" />
                  <path d="M0 0 C9 10, 14 26, 10 38 C3 28, -2 14, 0 0 Z" fill="url(#mangoLeaf)" />
                  <path d="M0 2 C-4 14, -4 30, 0 42 C4 30, 4 14, 0 2 Z" fill="#3B8E40" />
                  <circle cx="0" cy="6" r="7.5" fill="url(#marigoldOrange)" />
                </g>

                {/* Scalloped marigold chain along quadratic curve */}
                {Array.from({ length: beads }, (_, b) => {
                  const t = (b + 0.5) / beads;
                  const omt = 1 - t;
                  const bx = omt * omt * x0 + 2 * omt * t * xMid + t * t * x1;
                  const by = omt * omt * 10 + 2 * omt * t * 66 + t * t * 10;
                  return (
                    <circle
                      key={b}
                      cx={bx}
                      cy={by}
                      r={b % 3 === 1 ? 8.2 : 7.2}
                      fill={b % 2 === 0 ? 'url(#marigoldOrange)' : 'url(#marigoldYellow)'}
                    />
                  );
                })}

                {/* Sunday special lotus blossoms hanging under swags */}
                {isSunday && idx !== 4 && idx !== 5 && (
                  <g transform={`translate(${xMid}, 56)`}>
                    <ellipse cx="-6" cy="4" rx="5" ry="9" transform="rotate(-24 -6 4)" fill="#F48FB1" />
                    <ellipse cx="6" cy="4" rx="5" ry="9" transform="rotate(24 6 4)" fill="#F48FB1" />
                    <ellipse cx="0" cy="3" rx="5.5" ry="10" fill="#F06292" />
                    <circle cx="0" cy="6" r="3" fill="#FFD54F" />
                  </g>
                )}
              </g>
            );
          })}

          {/* Sunday radiant center sun medallion */}
          {isSunday && (
            <g transform="translate(720, 56)">
              <circle cx="0" cy="0" r="18" fill="url(#marigoldYellow)" stroke="#FFF5C0" strokeWidth="1.5" />
              <circle cx="0" cy="0" r="11" fill="#FF9800" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};

export const OrnateHeroBanner: React.FC = () => {
  const { activeDeityTheme, setActiveModule } = useMaha();

  return (
    <section
      aria-label={`${activeDeityTheme.deityName} Banner`}
      className="relative w-full overflow-hidden"
      style={{
        background: `linear-gradient(180deg, var(--deity-hero-from) 0%, var(--deity-hero-to) 100%)`,
      }}
    >
      {/* Full-width Marigold & Mango-Leaf Toran Garland + Hanging Brass Bells */}
      <ToranGarland isSunday={activeDeityTheme.dayIndex === 0} />

      {/* Subtle warm radial glow behind deity art */}
      <div
        className="pointer-events-none absolute left-4 sm:left-16 top-1/2 -translate-y-1/2 w-56 h-56 sm:w-72 sm:h-72 rounded-full blur-3xl opacity-55"
        style={{ background: 'var(--deity-glow)' }}
        aria-hidden="true"
      />

      {/* Main Banner Content */}
      <div className="relative z-20 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pt-14 sm:pt-20 lg:pt-24 pb-5 sm:pb-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
          {/* Left: Authentic Deity Illustration + Metallic Gold MAHA Branding */}
          <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveModule('themes')}
              title={`Switch daily deity theme (${activeDeityTheme.deityName})`}
              className="relative shrink-0 group cursor-pointer focus:outline-none"
            >
              <img
                src={activeDeityTheme.heroArtwork}
                alt={activeDeityTheme.deityName}
                className="w-20 h-20 sm:w-32 sm:h-32 lg:w-40 lg:h-40 object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105"
              />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="maha-gold-title font-display text-4xl sm:text-6xl lg:text-[66px] font-bold tracking-[0.06em] leading-none select-none">
                  MAHA
                </h2>
              </div>
              <p className="font-serif-italic text-sm sm:text-xl lg:text-[23px] text-[#FFE8B3] mt-1 leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
                AI Life Companion &bull; అమ్మ తోడుగా (Amma Thoduga)
              </p>
              <p className="text-[11px] sm:text-sm text-[#FBE6BE]/85 mt-0.5 tracking-wide">
                Every Moment. Every Goal. Every Version of You.
              </p>
            </div>
          </div>

          {/* Right: Glowing Telugu Deity Pill + Ornate Gold Temple-Arch Crest Badge */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 lg:justify-end shrink-0">
            {/* Glowing Telugu Deity Pill */}
            <button
              type="button"
              onClick={() => setActiveModule('themes')}
              className="flex items-center gap-2.5 px-4 py-2 rounded-full border-2 border-[#E8C26A]/85 bg-black/28 backdrop-blur-xs text-left transition-transform hover:scale-[1.02] cursor-pointer"
              style={{ boxShadow: '0 0 18px var(--deity-glow)' }}
            >
              <span className="w-7 h-7 rounded-full bg-amber-500/20 border border-[#F2C96B]/60 flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 text-[#FFD166]" />
              </span>
              <span className="leading-tight">
                <span className="block text-xs sm:text-sm font-semibold text-[#FFF7E2] whitespace-nowrap">
                  {activeDeityTheme.deityTelugu}
                </span>
                <span className="block text-[10px] sm:text-[11px] text-[#F5D993] whitespace-nowrap">
                  {activeDeityTheme.deityShortBanner}
                </span>
              </span>
            </button>

            {/* Ornate Gold Temple-Arch Day Crest Badge */}
            <button
              type="button"
              onClick={() => setActiveModule('themes')}
              className="relative flex flex-col items-center justify-center px-5 py-2.5 rounded-2xl border-2 border-[#F4CE72] text-center transition-transform hover:scale-[1.02] cursor-pointer min-w-[188px]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(246,214,132,0.96) 0%, rgba(214,162,62,0.96) 55%, rgba(182,126,34,0.98) 100%)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.65)',
              }}
            >
              <div className="flex items-center gap-1.5">
                <img
                  src={activeDeityTheme.avatarArtwork}
                  alt=""
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full object-cover border border-[#5D370A]"
                />
                <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider text-[#3A1E05] whitespace-nowrap">
                  {activeDeityTheme.crestTitle}
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold text-[#4D2907] mt-0.5 whitespace-nowrap">
                {activeDeityTheme.crestSubtitle}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
