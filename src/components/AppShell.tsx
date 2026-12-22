import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  BookHeart,
  CalendarDays,
  CheckSquare,
  Download,
  FileText,
  Flame,
  HeartPulse,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Palette,
  PlaySquare,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Users,
  Utensils,
  Volume2,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { LOTUS_EMBLEM_URL } from '../data/seedData';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { ModuleId } from '../types/maha';
import { getProfileDisplayName } from '../utils/notificationEngine';
import { CelebrationModal } from './CelebrationModal';
import { EmergencySosDrawer } from './EmergencySosDrawer';
import { FloatingCompanionBubble } from './FloatingCompanionBubble';
import { NotificationDrawer } from './NotificationDrawer';
import { OrnateHeroBanner } from './OrnateHeroBanner';
import { QuickActionModal } from './QuickActionModal';

const DRAWER_NAV_ITEMS: { id: ModuleId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', icon: Home },
  { id: 'themes', icon: Palette },
  { id: 'ai', icon: Sparkles },
  { id: 'health', icon: HeartPulse },
  { id: 'food', icon: Utensils },
  { id: 'fitness', icon: Activity },
  { id: 'calendar', icon: CalendarDays },
  { id: 'tasks', icon: CheckSquare },
  { id: 'shopping', icon: ShoppingBag },
  { id: 'money', icon: Wallet },
  { id: 'devotional', icon: Flame },
  { id: 'watch', icon: PlaySquare },
  { id: 'family', icon: Users },
  { id: 'diary', icon: BookHeart },
  { id: 'documents', icon: FileText },
  { id: 'settings', icon: Settings },
];

// Top Navigation Bar Pills matching the 7 attached reference screenshots
const TOP_NAV_PILLS: { id: ModuleId; label: string }[] = [
  { id: 'themes', label: 'Themes' },
  { id: 'home', label: 'My Home' },
  { id: 'tasks', label: 'My Day' },
  { id: 'health', label: 'Health' },
  { id: 'devotional', label: 'Devotional' },
  { id: 'money', label: 'My Money' },
  { id: 'diary', label: 'My Diary' },
];

// Floating Bottom Dock Items matching the 7 attached reference screenshots
const DOCK_ITEMS: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home Deck', icon: LayoutGrid },
  { id: 'devotional', label: 'Devotional', icon: Flame },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'food', label: 'Food', icon: Utensils },
  { id: 'money', label: 'My Money', icon: Wallet },
  { id: 'diary', label: 'My Diary', icon: BookHeart },
  { id: 'ai', label: 'AI Companion', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Award },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    userData,
    activeModule,
    setActiveModule,
    globalSearch,
    setGlobalSearch,
    activeDeityTheme,
    ui,
    toasts,
    dismissToast,
    speakTextAloud,
    signOut,
  } = useMaha();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [sosDrawerOpen, setSosDrawerOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [iosInstallModal, setIosInstallModal] = useState(false);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const unreadCount = useMemo(
    () => (userData?.notifications ?? []).filter((n) => !n.read && !n.completed).length,
    [userData?.notifications]
  );

  // Global cross-module search results
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q || !userData) return [];
    const results: { label: string; category: string; module: ModuleId }[] = [];

    userData.medicines.forEach((m) => {
      if (m.name.toLowerCase().includes(q) || m.doctorName.toLowerCase().includes(q)) {
        results.push({ label: `${m.name} (${m.dosage})`, category: 'Medicine', module: 'health' });
      }
    });
    userData.tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        results.push({ label: t.title, category: 'Task', module: 'tasks' });
      }
    });
    userData.shoppingItems.forEach((s) => {
      if (s.name.toLowerCase().includes(q)) {
        results.push({ label: `${s.name} · ${s.quantity}`, category: 'Shopping', module: 'shopping' });
      }
    });
    userData.recipes.forEach((r) => {
      if (r.title.toLowerCase().includes(q) || (r.teluguTitle || '').toLowerCase().includes(q)) {
        results.push({ label: r.title, category: 'Recipe', module: 'food' });
      }
    });
    userData.calendarEvents.forEach((c) => {
      if (c.title.toLowerCase().includes(q)) {
        results.push({ label: `${c.title} (${c.date})`, category: 'Calendar', module: 'calendar' });
      }
    });
    userData.diaryEntries.forEach((d) => {
      if (d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q)) {
        results.push({ label: d.title, category: 'Diary', module: 'diary' });
      }
    });
    userData.documents.forEach((doc) => {
      if (doc.title.toLowerCase().includes(q) || doc.fileName.toLowerCase().includes(q)) {
        results.push({ label: doc.title, category: 'Document', module: 'documents' });
      }
    });
    return results.slice(0, 8);
  }, [globalSearch, userData]);

  if (!userData) return null;

  const profile = userData.profile;
  const displayProfileName = getProfileDisplayName(profile);

  return (
    <div className="min-h-screen flex flex-col text-[var(--maha-text)]">
      {/* Top Colored Navigation Bar (Matching Reference UI Screenshots) */}
      <header
        className="sticky top-0 z-40 h-14 lg:h-16 px-3 sm:px-4 xl:px-5 border-b border-white/15 flex items-center justify-between gap-2 shadow-md"
        style={{ backgroundColor: 'var(--deity-nav-bg)' }}
      >
        {/* Left: Menu Drawer Button + Day Deity Emblem + MAHA Branding */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-label="Open all modules menu"
            onClick={() => setDrawerOpen(true)}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('home')}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            <img
              src={activeDeityTheme.avatarArtwork}
              alt={activeDeityTheme.deityName}
              className="w-9 h-9 rounded-full object-cover border-2 border-[#F4CE72] shadow-sm shrink-0"
            />
            <div className="leading-tight">
              <span className="block font-display text-base sm:text-lg font-bold tracking-wide text-white">
                MAHA
              </span>
              <span className="hidden 2xl:block text-[10px] text-white/75 whitespace-nowrap">
                Every Moment. Every Version of You.
              </span>
            </div>
          </button>
        </div>

        {/* Center: Crisp Rounded Pill Tabs (Desktop xl+) */}
        <nav aria-label="Primary Navigation" className="hidden xl:flex items-center gap-1">
          {TOP_NAV_PILLS.map((pill) => {
            const isActive = activeModule === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveModule(pill.id)}
                className={`px-2.5 2xl:px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  isActive ? 'maha-pill-btn-active' : 'maha-pill-btn'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Search Bar + Notification Bell + User Profile Pill */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Translucent Search Input */}
          <div className="relative hidden md:block w-32 xl:w-36 2xl:w-48">
            <Search className="w-3.5 h-3.5 text-white/70 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Global search"
              value={globalSearch}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/12 border border-white/20 text-xs text-white placeholder:text-white/65 focus:outline-none focus:bg-white/20"
            />
            {searchOpen && globalSearch.trim().length > 0 && (
              <div className="absolute right-0 mt-2 w-72 maha-card overflow-hidden z-50">
                {searchResults.length === 0 ? (
                  <p className="p-3.5 text-xs text-[var(--maha-text-muted)]">{ui.common.noResults}</p>
                ) : (
                  <ul className="divide-y divide-[var(--maha-border)]">
                    {searchResults.map((res, idx) => (
                      <li key={`${res.module}-${idx}`}>
                        <button
                          type="button"
                          onMouseDown={() => {
                            setActiveModule(res.module);
                            setGlobalSearch('');
                            setSearchOpen(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-[var(--maha-surface-alt)] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="text-xs font-medium text-[var(--maha-text)] truncate">{res.label}</span>
                          <span className="text-[10px] font-semibold text-[var(--deity-accent)] shrink-0">
                            {res.category}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Subtle Shakti Points Pill */}
          <button
            type="button"
            data-testid="navbar-shakti-pill"
            aria-label={`${userData.achievements.totalPoints} ${ui.common.shaktiPoints}`}
            onClick={() => setActiveModule('family')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFF6DC]/15 hover:bg-[#FFF6DC]/25 border border-[#F4CE72]/60 text-[#FFE8A3] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
            title={`${ui.common.shaktiPoints} & Milestone Badges`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F7D774] shrink-0" />
            <span className="font-mono-num">{userData.achievements.totalPoints}</span>
            <span className="hidden md:inline">
              {profile.preferredLanguage === 'te' ? 'శక్తి' : 'Shakti'}
            </span>
          </button>

          {/* Quick SOS Emergency Button */}
          <button
            type="button"
            data-testid="navbar-sos-btn"
            aria-label="Open Quick SOS Emergency Contacts"
            onClick={() => setSosDrawerOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-600 border border-rose-300/60 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors shadow-xs"
            title="Quick SOS Emergency Contacts"
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">SOS</span>
          </button>

          {/* Notification Bell with Badge */}
          <button
            type="button"
            aria-label={`Notifications (${unreadCount} unread)`}
            onClick={() => setNotifDrawerOpen(true)}
            className="relative w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 border border-white text-[10px] font-mono-num font-bold text-white flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Cream Profile Pill */}
          <button
            type="button"
            aria-label="Open Settings and Profile"
            onClick={() => setActiveModule('settings')}
            className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-lg maha-pill-btn cursor-pointer"
          >
            <img
              src={profile.profileImage || LOTUS_EMBLEM_URL}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover border border-[var(--deity-card-border)]"
            />
            <span className="hidden sm:inline text-xs font-bold text-[var(--maha-text)] max-w-[115px] truncate">
              {displayProfileName}
            </span>
          </button>
        </div>
      </header>

      {/* Full-Width Ornate Hero Banner Directly Beneath Navbar */}
      <OrnateHeroBanner />

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-10 pt-3 pb-28 sm:pb-32">
        {children}
      </main>

      {/* Floating Bottom-Right MAHA AI Companion Chat Bubble */}
      <FloatingCompanionBubble />

      {/* Circular "+" Quick Action Button in Bottom-Right Corner (Matching Reference UI) */}
      <button
        type="button"
        aria-label={ui.common.quickAdd}
        onClick={() => setQuickAddOpen(true)}
        className="fixed bottom-[70px] sm:bottom-5 right-4 sm:right-5 z-40 w-12 h-12 sm:w-13 sm:h-13 rounded-full text-white border-2 border-[#FFF3D1] flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        style={{
          backgroundColor: 'var(--deity-active-pill)',
          boxShadow: '0 0 18px var(--deity-glow), 0 4px 14px rgba(0,0,0,0.38)',
        }}
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* Floating Rounded Bottom Dock Navigation (Desktop & Tablet — Matching Reference Screenshots) */}
      <nav
        aria-label="Floating Bottom Dock Navigation"
        className="hidden lg:flex fixed bottom-3.5 left-1/2 -translate-x-1/2 z-30 maha-dock rounded-2xl px-2.5 py-1.5 items-center gap-1"
      >
        {DOCK_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeModule === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveModule(id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'maha-pill-btn-active'
                  : 'text-[var(--maha-text)] hover:bg-[var(--maha-surface-alt)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Compact Mobile Bottom Dock (< 1024px) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[var(--maha-surface)] border-t-2 border-[var(--deity-card-border)] grid grid-cols-5 items-center shadow-lg"
      >
        {(
          [
            { id: 'home', icon: Home, label: 'Home' },
            { id: 'devotional', icon: Flame, label: 'Pooja' },
            { id: 'health', icon: HeartPulse, label: 'Health' },
            { id: 'ai', icon: Sparkles, label: 'MAHA AI' },
          ] as const
        ).map(({ id, icon: Icon, label }) => {
          const active = activeModule === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveModule(id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-[var(--deity-accent)] font-bold' : 'text-[var(--maha-text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="h-full flex flex-col items-center justify-center gap-0.5 text-[var(--maha-text-muted)] cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] leading-none">More</span>
        </button>
      </nav>

      {/* Slide-out Full 16-Module Navigation Drawer (Desktop & Mobile Hamburger) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs">
          <div className="w-72 max-w-[85vw] h-full bg-[var(--maha-surface)] border-r-2 border-[var(--deity-card-border)] flex flex-col shadow-2xl">
            <div
              className="h-16 px-4 flex items-center justify-between text-white"
              style={{ backgroundColor: 'var(--deity-nav-bg)' }}
            >
              <div className="flex items-center gap-2.5">
                <img
                  src={activeDeityTheme.avatarArtwork}
                  alt={activeDeityTheme.deityName}
                  className="w-9 h-9 rounded-full object-cover border-2 border-[#F4CE72]"
                />
                <div className="leading-tight">
                  <span className="block font-display text-lg font-bold">MAHA</span>
                  <span className="block text-[10px] text-[#FFE4A0]">
                    {activeDeityTheme.englishDay} &bull; {activeDeityTheme.teluguDay}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-b border-[var(--maha-border)]">
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={ui.common.searchPlaceholder}
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] text-xs"
              />
            </div>

            <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
              {DRAWER_NAV_ITEMS.map(({ id, icon: Icon }) => {
                const active = activeModule === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveModule(id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      active
                        ? 'maha-pill-btn-active'
                        : 'text-[var(--maha-text)] hover:bg-[var(--maha-surface-alt)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{ui.nav[id]}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-[var(--maha-border)] space-y-2">
              {!isInstalled && (isInstallable || isIOS) && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    if (isInstallable) install();
                    else setIosInstallModal(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold maha-pill-btn-active cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install MAHA PWA</span>
                </button>
              )}
              <button
                type="button"
                onClick={signOut}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--maha-text-muted)] hover:bg-[var(--maha-surface-alt)] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{ui.common.signOut}</span>
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Drawers & Modals */}
      <NotificationDrawer open={notifDrawerOpen} onClose={() => setNotifDrawerOpen(false)} />
      <EmergencySosDrawer open={sosDrawerOpen} onClose={() => setSosDrawerOpen(false)} />
      <QuickActionModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <CelebrationModal />

      {/* iOS PWA Install Instructions */}
      {iosInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm maha-card p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold">Install MAHA on iPhone / iPad</h3>
            <p className="mt-2 text-sm text-[var(--maha-text-muted)] leading-relaxed">
              1. Tap the <strong>Share</strong> icon in Safari.
              <br />
              2. Scroll down and select <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setIosInstallModal(false)}
              className="mt-4 w-full py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--deity-active-pill)' }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed bottom-16 lg:bottom-5 left-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-medium shadow-lg">
          <WifiOff className="w-4 h-4" />
          <span>Offline Mode — Local data active</span>
        </div>
      )}

      {/* Day-Themed Live Toast Notification Stack (Top-Right under navbar, clear of content) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-[68px] right-4 z-40 space-y-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto maha-card-gold p-3.5 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <img
                  src={toast.avatarUrl || activeDeityTheme.avatarArtwork}
                  alt={activeDeityTheme.deityName}
                  className="w-9 h-9 rounded-full object-cover border-2 border-[var(--deity-gold)] shrink-0 mt-0.5"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[var(--deity-accent-strong)]">
                    {toast.title}
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-[var(--maha-text)] mt-0.5 leading-snug">
                    {toast.message}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-testid="toast-replay-btn"
                  aria-label="Replay notification aloud"
                  title="Replay aloud"
                  onClick={() =>
                    speakTextAloud(toast.spokenText || `${toast.title}. ${toast.message}`)
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-[var(--deity-accent-strong)] bg-[var(--deity-accent-soft)] hover:opacity-90 border border-[var(--deity-accent-border)] cursor-pointer transition-opacity"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  aria-label="Dismiss alert"
                  onClick={() => dismissToast(toast.id)}
                  className="p-1 text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
