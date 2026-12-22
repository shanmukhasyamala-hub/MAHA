import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Flame,
  Footprints,
  Mic,
  MicOff,
  Minus,
  Plus,
  Receipt,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Utensils,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { useVoiceAssistant } from '../hooks/useVoice';
import type { DashboardWidgetPrefs, ModuleId } from '../types/maha';
import { computeMedicineAlerts, getTodayISO } from '../utils/healthLogic';
import { formatPersonalizedNotification } from '../utils/notificationEngine';
import { getBadgeProgress, SHAKTI_BADGES, SHAKTI_MILESTONES } from '../utils/shaktiEngine';

interface WeatherState {
  tempC: number;
  condition: string;
  city: string;
}

const CITY_COORDS: Record<string, { lat: number; lon: number }> = {
  hyderabad: { lat: 17.385, lon: 78.4867 },
  vijayawada: { lat: 16.5062, lon: 80.648 },
  visakhapatnam: { lat: 17.6868, lon: 83.2185 },
  bengaluru: { lat: 12.9716, lon: 77.5946 },
  chennai: { lat: 13.0827, lon: 80.2707 },
  mumbai: { lat: 19.076, lon: 72.8777 },
  delhi: { lat: 28.6139, lon: 77.209 },
  tirupati: { lat: 13.6288, lon: 79.4192 },
};

const QUICK_MODULE_PILLS: { id: ModuleId; label: string }[] = [
  { id: 'home', label: 'My Home' },
  { id: 'tasks', label: 'My Day' },
  { id: 'health', label: 'Health & Meds' },
  { id: 'devotional', label: 'Pooja & Devotional' },
  { id: 'food', label: 'Food Log' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'money', label: 'My Money' },
  { id: 'diary', label: 'My Diary' },
  { id: 'fitness', label: 'Fitness & Yoga' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'watch', label: 'Watch & Learn' },
  { id: 'family', label: 'Family' },
  { id: 'documents', label: 'Documents' },
  { id: 'settings', label: 'Settings' },
];

/** Visual Water Glass SVG matching the 8-glass hydration row in all 7 reference screenshots */
const WaterGlassIcon: React.FC<{ filled: boolean; index: number; onClick: () => void }> = ({
  filled,
  index,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`Water glass ${index + 1} (${filled ? 'drunk' : 'empty'})`}
    title={filled ? 'Logged glass' : 'Tap to log glass'}
    className="group p-0.5 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
  >
    <svg viewBox="0 0 34 44" className="w-7 h-9 sm:w-8 sm:h-10" aria-hidden="true">
      {/* Glass silhouette */}
      <path
        d="M5 4 L29 4 L25.5 39 C25.3 40.8 23.8 42 22 42 L12 42 C10.2 42 8.7 40.8 8.5 39 Z"
        fill={filled ? '#E3F2FD' : '#F3F7FA'}
        stroke="#6B8BA4"
        strokeWidth="1.7"
      />
      {/* Water liquid fill */}
      {filled ? (
        <>
          <path
            d="M7.2 15.5 L26.8 15.5 L24.6 38.5 C24.4 39.8 23.3 40.6 22 40.6 L12 40.6 C10.7 40.6 9.6 39.8 9.4 38.5 Z"
            fill="#4DA3E2"
          />
          <ellipse cx="17" cy="15.5" rx="9.8" ry="2.2" fill="#81C4F4" />
        </>
      ) : (
        <path
          d="M8.5 29 L25.5 29 L24.6 38.5 C24.4 39.8 23.3 40.6 22 40.6 L12 40.6 C10.7 40.6 9.6 39.8 9.4 38.5 Z"
          fill="#CFE4F4"
          opacity="0.55"
        />
      )}
      {/* Top glass rim highlight */}
      <ellipse cx="17" cy="4.2" rx="12" ry="1.8" fill="none" stroke="#6B8BA4" strokeWidth="1.4" />
    </svg>
  </button>
);

export const MyHomeModule: React.FC = () => {
  const {
    userData,
    activeDeityTheme,
    ui,
    setActiveModule,
    logWaterGlass,
    markMedicineDose,
    toggleTask,
    toggleDailyPoojaItem,
    addTask,
    addShoppingItem,
    addDiaryEntry,
    triggerPersonalizedNotification,
    updatePreferences,
    pushToast,
    openCelebration,
  } = useMaha();

  const [showCustomize, setShowCustomize] = useState(false);
  const [brainDump, setBrainDump] = useState('');
  const [weather, setWeather] = useState<WeatherState>({
    tempC: 24,
    condition: 'Sunny',
    city: userData?.profile.preferences.weatherCity || 'Hyderabad',
  });

  const voice = useVoiceAssistant(userData?.profile.preferences.voiceRate ?? 1.0);

  const cityKey = (userData?.profile.preferences.weatherCity || 'Hyderabad').toLowerCase().trim();

  useEffect(() => {
    const coords = CITY_COORDS[cityKey] ?? CITY_COORDS.hyderabad;
    let active = true;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code&timezone=auto`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.current) return;
        const code = Number(json.current.weather_code ?? 0);
        const condition =
          code === 0
            ? 'Sunny'
            : code <= 3
              ? 'Partly Cloudy'
              : code >= 51 && code <= 82
                ? 'Light Rain'
                : 'Pleasant';
        setWeather({
          tempC: Math.round(Number(json.current.temperature_2m)),
          condition,
          city: userData?.profile.preferences.weatherCity || 'Hyderabad',
        });
      })
      .catch(() => {
        // Keep clean fallback silently
      });
    return () => {
      active = false;
    };
  }, [cityKey, userData?.profile.preferences.weatherCity]);

  const today = getTodayISO();

  const stats = useMemo(() => {
    if (!userData) return null;
    const summary = userData.dailySummaries[today] ?? { date: today, waterGlasses: 0, steps: 0 };
    const activeMeds = userData.medicines.filter((m) => m.status === 'active');
    const pendingTasks = userData.tasks.filter((t) => !t.completed);
    const upcomingAppts = userData.appointments
      .filter((a) => a.status === 'upcoming')
      .sort((a, b) => a.date.localeCompare(b.date));
    const todayMeals = userData.foodLogs.filter((f) => f.date === today);
    const todayCalories = todayMeals.reduce((sum, f) => sum + f.calories, 0);
    const todayProtein = todayMeals.reduce((sum, f) => sum + f.protein, 0);
    const todaySteps =
      userData.fitnessLogs
        .filter((f) => f.date === today)
        .reduce((sum, f) => sum + f.steps, 0) || summary.steps;
    const celebrations = userData.calendarEvents
      .filter((e) => e.category === 'Birthday' || e.category === 'Anniversary' || e.category === 'Festival')
      .slice(0, 3);
    const unpaidBills = userData.homeBills.filter((b) => !b.paid);

    // First low-stock or expiring medicine alert
    const lowStockAlert = activeMeds
      .map((m) => ({ med: m, alerts: computeMedicineAlerts(m) }))
      .find((entry) => entry.alerts.isLowStock || entry.alerts.isExpiringSoon);

    return {
      waterGlasses: summary.waterGlasses,
      activeMeds,
      pendingTasks,
      upcomingAppts,
      todayMeals,
      todayCalories,
      todayProtein,
      todaySteps,
      celebrations,
      unpaidBills,
      lowStockAlert,
    };
  }, [today, userData]);

  if (!userData || !stats) return null;

  const { profile } = userData;
  const widgets = profile.preferences.dashboardWidgets;
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const displayName = profile.preferences.prefixAmma
    ? `${profile.nickname || profile.name} Amma`
    : profile.nickname || profile.name;

  const shortDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // Day-specific Pooja checklist progress
  const poojaItems = activeDeityTheme.defaultPoojaItems.map((item) => {
    const key = `${today}_${item.id}`;
    const done = userData.dailyPoojaChecks?.[key] ?? item.defaultDone;
    return { ...item, done };
  });
  const poojaDoneCount = poojaItems.filter((i) => i.done).length;
  const poojaPercent = Math.round((poojaDoneCount / Math.max(1, poojaItems.length)) * 100);

  const isDoseTaken = (medicineId: string, slot: 'morning' | 'afternoon' | 'night') =>
    userData.medicineLogs.some(
      (l) => l.medicineId === medicineId && l.date === today && l.slot === slot && l.status === 'taken'
    );

  const waterGoal = profile.preferences.dailyWaterGoal || 8;
  const waterMl = stats.waterGlasses * 250;
  const waterReminderText = formatPersonalizedNotification({
    language: profile.notificationLanguage,
    name: profile.notificationName || profile.nickname || profile.name || 'Maha',
    prefixAmma: profile.preferences.prefixAmma,
    category: 'water',
    params: { targetGlasses: waterGoal },
  });

  const toggleWidget = (key: keyof DashboardWidgetPrefs) => {
    updatePreferences({
      dashboardWidgets: {
        ...widgets,
        [key]: !widgets[key],
      },
    });
  };

  const handleBrainDumpSave = (destination: 'task' | 'shopping' | 'diary') => {
    const text = brainDump.trim();
    if (!text) return;
    if (destination === 'task') {
      addTask({
        title: text,
        category: 'Personal',
        dueDate: today,
        priority: 'medium',
        recurring: 'none',
        completed: false,
      });
    } else if (destination === 'shopping') {
      addShoppingItem({
        listName: 'Quick Household',
        name: text,
        quantity: '1 unit',
        category: 'Groceries',
        estimatedPrice: 80,
        priority: 'normal',
        purchased: false,
      });
    } else {
      addDiaryEntry({
        date: today,
        title: text.slice(0, 48),
        content: text,
        mood: 'peaceful',
        isFavorite: false,
      });
    }
    setBrainDump('');
    pushToast(
      activeDeityTheme.notificationTitle,
      `Saved to ${destination === 'task' ? 'My Tasks' : destination === 'shopping' ? 'Shopping' : 'My Diary'}.`,
      'success',
      activeDeityTheme.avatarArtwork
    );
  };

  // Group medicines cleanly by Morning / Afternoon / Night slot matching the reference UI
  const slotGroups: Array<{
    slot: 'morning' | 'afternoon' | 'night';
    heading: string;
    items: Array<{ med: typeof stats.activeMeds[number]; time: string; taken: boolean }>;
  }> = [
    { slot: 'morning', heading: 'Morning (After Breakfast)', items: [] },
    { slot: 'afternoon', heading: 'Afternoon (1:30 PM)', items: [] },
    { slot: 'night', heading: 'Night (9:00 PM)', items: [] },
  ];

  stats.activeMeds.forEach((med) => {
    med.schedule.forEach((sc) => {
      if (!sc.enabled) return;
      const group = slotGroups.find((g) => g.slot === sc.slot);
      if (group) {
        group.items.push({ med, time: sc.time, taken: isDoseTaken(med.id, sc.slot) });
      }
    });
  });

  return (
    <div className="space-y-5">
      {/* 1. Greeting & Quick-Navigation Pills Card (Directly under Hero Banner, matching Reference UI) */}
      <section className="maha-card px-4 sm:px-6 py-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm sm:text-[15px]">
            <h1 className="font-bold text-[var(--maha-text)]">
              {activeDeityTheme.greeting} &bull; {timeGreeting}, {displayName}! 🙏
            </h1>
            <span className="text-xs sm:text-sm text-[var(--maha-text-muted)]">
              {activeDeityTheme.teluguDay} &bull; {shortDate} &bull; {weather.city} &bull; {weather.tempC}°C{' '}
              {weather.condition}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomize((s) => !s)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] text-xs font-semibold text-[var(--maha-text)] hover:bg-[var(--deity-accent-soft)] cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Widgets</span>
          </button>
        </div>

        {/* Horizontal Quick-Module Pill Row matching the reference screenshot */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {QUICK_MODULE_PILLS.map((pill) => {
            const isActive = pill.id === 'home';
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActiveModule(pill.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  isActive
                    ? 'maha-pill-btn-active'
                    : 'bg-[var(--maha-surface-alt)] text-[var(--maha-text)] border border-[var(--maha-border)] hover:bg-[var(--deity-accent-soft)]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Optional Widget Customizer */}
      {showCustomize && (
        <section className="maha-card p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold">Customize Dashboard Widgets</h2>
            <button
              type="button"
              onClick={() => setShowCustomize(false)}
              className="text-xs font-bold text-[var(--deity-accent)] cursor-pointer"
            >
              Done
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(widgets) as (keyof DashboardWidgetPrefs)[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleWidget(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize transition-colors cursor-pointer ${
                  widgets[key]
                    ? 'maha-pill-btn-active'
                    : 'border-[var(--maha-border)] text-[var(--maha-text-muted)]'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 2. Primary 3-Column Reference Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Column 1: Day-Specific Pooja / Devotional Checklist (Gold-bordered Hero Card) */}
        {widgets.devotional && (
          <section className="maha-card-gold p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={activeDeityTheme.avatarArtwork}
                    alt={activeDeityTheme.deityName}
                    className="w-9 h-9 rounded-full object-cover border-2 border-[var(--deity-gold)] shrink-0"
                  />
                  <h2 className="font-display text-base sm:text-lg font-bold text-[var(--maha-text)] leading-snug">
                    {activeDeityTheme.poojaCardTitle}
                  </h2>
                </div>
                <Flame className="w-5 h-5 text-[var(--deity-accent)] shrink-0 mt-1" />
              </div>

              <p className="text-xs font-semibold text-[var(--maha-text-muted)] mt-2">
                <span className="font-mono-num text-[var(--deity-accent-strong)]">{poojaPercent}% Completed</span>{' '}
                &bull; {activeDeityTheme.poojaCardSubtitle}
              </p>

              {/* Progress Bar */}
              <div className="h-2 rounded-full bg-[var(--maha-surface-alt)] overflow-hidden mt-2 mb-4 border border-[var(--maha-border)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${poojaPercent}%`, backgroundColor: 'var(--deity-active-pill)' }}
                />
              </div>

              {/* Interactive Day Pooja Checklist */}
              <ul className="space-y-2.5">
                {poojaItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggleDailyPoojaItem(item.id)}
                      className="w-full flex items-center gap-2.5 text-left group cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          item.done
                            ? 'text-white'
                            : 'border-2 border-[var(--maha-border)] bg-[var(--maha-surface)]'
                        }`}
                        style={item.done ? { backgroundColor: 'var(--deity-active-pill)' } : undefined}
                      >
                        {item.done && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span
                        className={`text-sm leading-snug ${
                          item.done
                            ? 'text-[var(--maha-text)] font-medium'
                            : 'text-[var(--maha-text-muted)] group-hover:text-[var(--maha-text)]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 pt-3 border-t border-[var(--maha-border)] flex items-center justify-between">
              <span className="text-xs text-[var(--maha-text-muted)] italic truncate max-w-[180px]">
                {activeDeityTheme.greetingTelugu}
              </span>
              <button
                type="button"
                onClick={() => setActiveModule('devotional')}
                className="text-xs font-bold text-[var(--deity-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Open Pooja Space</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        )}

        {/* Column 2: Today's Medicines • మందుల వేళ */}
        {widgets.medicines && (
          <section className="maha-card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--maha-text)]">
                  Today&rsquo;s Medicines &bull; మందుల వేళ
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveModule('health')}
                  className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer shrink-0"
                >
                  Manage All
                </button>
              </div>

              <div className="space-y-3.5">
                {slotGroups.map((group) => (
                  <div key={group.slot}>
                    <p className="text-xs font-bold text-[var(--maha-text)]">{group.heading}</p>
                    {group.items.length === 0 ? (
                      <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">No dose scheduled</p>
                    ) : (
                      <div className="mt-1 space-y-1.5">
                        {group.items.map(({ med, time, taken }) => (
                          <div
                            key={`${med.id}-${group.slot}`}
                            className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-[var(--maha-text)]">{med.name}</span>
                              <span className="text-[var(--maha-text-muted)]">
                                {' '}
                                — {taken ? `Taken ✓ (${time})` : med.dosage}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => markMedicineDose(med.id, group.slot, 'taken')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                                taken
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300'
                                  : 'maha-pill-btn-active'
                              }`}
                            >
                              {taken ? `✓ Taken` : `Mark Taken (${time})`}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Warm Low-Stock / Expiry Alert Box matching reference */}
            <div className="mt-4">
              {stats.lowStockAlert ? (
                <button
                  type="button"
                  onClick={() => setActiveModule('health')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400/80 text-left flex items-center gap-2 text-xs font-semibold text-amber-950 dark:text-amber-200 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>{stats.lowStockAlert.alerts.isLowStock ? 'Low Stock:' : 'Expiring Soon:'}</strong>{' '}
                    {stats.lowStockAlert.med.name} (
                    {stats.lowStockAlert.alerts.isLowStock
                      ? `${stats.lowStockAlert.alerts.daysOfStockLeft} days remaining`
                      : `expires in ${stats.lowStockAlert.alerts.daysUntilExpiry} days`}
                    )
                  </span>
                </button>
              ) : (
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  All active medicine stocks are healthy.
                </p>
              )}
            </div>
          </section>
        )}

        {/* Column 3: Water Intake & Hydration (8 Visual Glasses + Add Glass + Roman Telugu Alert Strip) */}
        {widgets.water && (
          <section className="maha-card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--maha-text)]">
                  Water Intake &amp; Hydration
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    triggerPersonalizedNotification('water', activeDeityTheme.notificationTitle, {
                      targetGlasses: waterGoal,
                    })
                  }
                  className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
                >
                  Remind me
                </button>
              </div>

              <p className="text-xs sm:text-sm font-semibold text-[var(--maha-text)] mt-2 font-mono-num">
                Water Intake: {stats.waterGlasses} / {waterGoal} Glasses ({waterMl} ml)
              </p>

              {/* 8 Visual Interactive Water Glasses */}
              <div className="mt-3 flex items-center justify-between gap-1">
                {Array.from({ length: Math.min(8, waterGoal) }, (_, idx) => (
                  <WaterGlassIcon
                    key={idx}
                    index={idx}
                    filled={idx < stats.waterGlasses}
                    onClick={() => {
                      const delta = idx < stats.waterGlasses ? idx - stats.waterGlasses : idx + 1 - stats.waterGlasses;
                      logWaterGlass(delta === 0 ? 1 : delta);
                    }}
                  />
                ))}
              </div>

              {/* - and + Add Glass Buttons */}
              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Remove one glass of water"
                  onClick={() => logWaterGlass(-1)}
                  className="w-10 h-10 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] flex items-center justify-center hover:bg-[var(--deity-accent-soft)] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => logWaterGlass(1)}
                  className="flex-1 h-10 px-4 rounded-xl maha-pill-btn font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Glass</span>
                </button>
              </div>
            </div>

            {/* Warm Gold Personalized Water Reminder Box matching reference */}
            <button
              type="button"
              onClick={() =>
                triggerPersonalizedNotification('water', activeDeityTheme.notificationTitle, {
                  targetGlasses: waterGoal,
                })
              }
              className="mt-4 w-full px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400/90 text-left flex items-center gap-2.5 cursor-pointer hover:bg-amber-100/70 transition-colors"
            >
              <img
                src={activeDeityTheme.avatarArtwork}
                alt=""
                aria-hidden="true"
                className="w-7 h-7 rounded-full object-cover border border-amber-500 shrink-0"
              />
              <div className="min-w-0 text-xs">
                <p className="font-bold text-[var(--maha-text)] truncate">{waterReminderText}</p>
                <p className="text-[11px] text-[var(--maha-text-muted)]">
                  Tap to test live {activeDeityTheme.teluguDay} notification
                </p>
              </div>
            </button>
          </section>
        )}
      </div>

      {/* 3. Brain Dump & Voice Capture Card (Visible right below 3-column grid in all 7 reference images) */}
      <section className="maha-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--deity-accent)]" />
            <h2 className="font-display text-lg font-bold text-[var(--maha-text)]">
              Brain Dump &amp; Voice Capture
            </h2>
          </div>
          <span className="text-xs font-extrabold tracking-widest uppercase text-[var(--deity-accent)]">
            MY JOURNEY
          </span>
        </div>

        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={brainDump}
              onChange={(e) => setBrainDump(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && brainDump.trim()) {
                  e.preventDefault();
                  handleBrainDumpSave('task');
                }
              }}
              placeholder="Speak or type anything on your mind (Telugu or English) — e.g. Buy jasmine flowers, call Dr. Rao..."
              className="w-full pl-4 pr-12 py-2.5 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--deity-accent)]"
            />
            {voice.speechRecognitionSupported && (
              <button
                type="button"
                aria-label={voice.isListening ? 'Stop voice capture' : 'Start voice capture'}
                onClick={() =>
                  voice.isListening
                    ? voice.stopListening()
                    : voice.startListening('te-IN', (text: string) => {
                        setBrainDump((prev) => (prev ? `${prev} ${text}` : text));
                      })
                }
                className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg cursor-pointer ${
                  voice.isListening
                    ? 'bg-red-500 text-white animate-pulse'
                    : 'text-[var(--deity-accent)] hover:bg-[var(--deity-accent-soft)]'
                }`}
              >
                {voice.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleBrainDumpSave('task')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold maha-pill-btn-active cursor-pointer"
            >
              + Save Task
            </button>
            <button
              type="button"
              onClick={() => handleBrainDumpSave('shopping')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold maha-pill-btn cursor-pointer"
            >
              + Shopping
            </button>
            <button
              type="button"
              onClick={() => handleBrainDumpSave('diary')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold maha-pill-btn cursor-pointer"
            >
              + Diary Note
            </button>
          </div>
        </div>
      </section>

      {/* 4. Secondary Interconnected Summary Cards (Walking, Meals, Tasks, Appointments, Bills & Celebrations) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 Cols: Pending Tasks + Upcoming Doctor Visits */}
        <div className="lg:col-span-7 space-y-5">
          {widgets.tasks && (
            <section className="maha-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-bold">{ui.home.pendingTasks}</h3>
                <button
                  type="button"
                  onClick={() => setActiveModule('tasks')}
                  className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
                >
                  View All ({stats.pendingTasks.length})
                </button>
              </div>
              {stats.pendingTasks.length === 0 ? (
                <p className="text-sm text-[var(--maha-text-muted)]">All tasks completed for today!</p>
              ) : (
                <ul className="divide-y divide-[var(--maha-border)]">
                  {stats.pendingTasks.slice(0, 4).map((task) => (
                    <li key={task.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[var(--maha-text-muted)] mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--maha-text)] truncate">{task.title}</p>
                          <p className="text-xs text-[var(--maha-text-muted)]">
                            {task.category} &bull; Due {task.dueDate}
                            {task.reminderTime ? ` • ${task.reminderTime}` : ''}
                          </p>
                        </div>
                      </button>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md capitalize shrink-0 ${
                          task.priority === 'high'
                            ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                            : 'bg-[var(--maha-surface-alt)] text-[var(--maha-text-muted)]'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {widgets.appointments && (
            <section className="maha-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-[var(--deity-accent)]" />
                  <h3 className="font-display text-base font-bold">{ui.home.upcomingAppointments}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('health')}
                  className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
                >
                  Open Health
                </button>
              </div>
              <div className="space-y-3">
                {stats.upcomingAppts.slice(0, 2).map((appt) => (
                  <div
                    key={appt.id}
                    className="p-3.5 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold">{appt.doctorName}</p>
                      <p className="text-xs text-[var(--maha-text-muted)]">
                        {appt.speciality} &bull; {appt.hospital}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-xs font-mono-num font-bold text-[var(--deity-accent-strong)]">
                        {appt.date}
                      </p>
                      <p className="text-xs font-mono-num text-[var(--maha-text-muted)]">{appt.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right 5 Cols: Shakti Points + Walking + Meals + Celebrations + Bills */}
        <div className="lg:col-span-5 space-y-5">
          {/* Shakti Points & Milestone Badges Encouraging Card */}
          <section className="maha-card-gold p-4 space-y-3" data-testid="home-shakti-card">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[var(--deity-accent)] shrink-0" />
                <h3 className="font-display text-base font-bold">{ui.common.shaktiPoints}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('family')}
                className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
              >
                All Badges
              </button>
            </div>

            {(() => {
              const ach = userData.achievements;
              const nextM =
                SHAKTI_MILESTONES.find((m) => m > ach.totalPoints) ??
                SHAKTI_MILESTONES[SHAKTI_MILESTONES.length - 1];
              const pct = Math.min(100, Math.round((ach.totalPoints / nextM) * 100));
              const unlockedBadges = SHAKTI_BADGES.filter(
                (b) => getBadgeProgress(b.id, userData).unlocked
              );
              return (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-2xl font-bold font-mono-num text-[var(--maha-text)]">
                      ✦ {ach.totalPoints.toLocaleString('en-IN')}{' '}
                      <span className="text-xs font-sans font-semibold text-[var(--maha-text-muted)]">
                        {profile.preferredLanguage === 'te' ? 'శక్తి' : 'Shakti'}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openCelebration({
                          kind: 'milestone',
                          title: `${ach.totalPoints} Shakti Points Strong!`,
                          subtitle: `${unlockedBadges.length} of ${SHAKTI_BADGES.length} traditional badges unlocked.`,
                          totalPoints: ach.totalPoints,
                          milestonePoints: ach.totalPoints,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold maha-pill-btn-active cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Celebrate</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[var(--maha-text-muted)]">
                      <span>
                        {unlockedBadges.length}/{SHAKTI_BADGES.length} badges unlocked
                      </span>
                      <span className="font-mono-num">Next milestone: {nextM}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--maha-surface-alt)] overflow-hidden border border-[var(--maha-border)]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--deity-active-pill)' }}
                      />
                    </div>
                  </div>
                </>
              );
            })()}
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {widgets.walking && (
              <section className="maha-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    <Footprints className="w-4 h-4 text-[var(--deity-accent)]" />
                    Walking
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveModule('fitness')}
                    className="text-[11px] font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
                  >
                    Log
                  </button>
                </div>
                <p className="text-2xl font-bold font-mono-num">{stats.todaySteps.toLocaleString('en-IN')}</p>
                <p className="text-[11px] text-[var(--maha-text-muted)] mt-0.5">
                  Goal: {profile.preferences.dailyStepGoal.toLocaleString('en-IN')} steps
                </p>
              </section>
            )}

            {widgets.meals && (
              <section className="maha-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    <Utensils className="w-4 h-4 text-[var(--deity-accent)]" />
                    Meals (Approx.)
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveModule('food')}
                    className="text-[11px] font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
                  >
                    Kitchen
                  </button>
                </div>
                <p className="text-2xl font-bold font-mono-num">
                  {stats.todayCalories} <span className="text-xs font-normal">kcal</span>
                </p>
                <p className="text-[11px] text-[var(--maha-text-muted)] mt-0.5">
                  Protein ~{stats.todayProtein}g / {profile.preferences.dailyProteinGoal}g
                </p>
              </section>
            )}
          </div>

          {widgets.celebrations && (
            <section className="maha-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[var(--deity-accent)]" />
                  <h3 className="font-display text-base font-bold">{ui.home.celebrations}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('calendar')}
                  className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
                >
                  Calendar
                </button>
              </div>
              <ul className="space-y-2.5 text-sm">
                {stats.celebrations.map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{ev.title}</p>
                      <p className="text-xs text-[var(--maha-text-muted)]">{ev.category}</p>
                    </div>
                    <span className="text-xs font-mono-num font-bold text-[var(--deity-accent-strong)] shrink-0">
                      {ev.date}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {widgets.bills && stats.unpaidBills.length > 0 && (
            <section className="maha-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[var(--deity-accent)]" />
                  <h3 className="font-display text-base font-bold">{ui.home.upcomingBills}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('tasks')}
                  className="text-xs font-bold text-[var(--deity-accent)] hover:underline cursor-pointer"
                >
                  Home Hub
                </button>
              </div>
              <ul className="space-y-2 text-sm">
                {stats.unpaidBills.slice(0, 2).map((bill) => (
                  <li key={bill.id} className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{bill.title}</p>
                      <p className="text-xs text-[var(--maha-text-muted)]">Due {bill.dueDate}</p>
                    </div>
                    <span className="font-mono-num font-bold">₹{bill.amount.toLocaleString('en-IN')}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {widgets.quote && (
            <section className="maha-card-gold p-4 flex items-center gap-3">
              <Activity className="w-5 h-5 text-[var(--deity-accent)] shrink-0" />
              <p className="text-xs text-[var(--maha-text)] leading-relaxed italic">
                &ldquo;{activeDeityTheme.blessingQuote}&rdquo;
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
