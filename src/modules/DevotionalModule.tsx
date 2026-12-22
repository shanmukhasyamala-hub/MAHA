import React, { useState } from 'react';
import { Check, Flame, MapPin, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { DEVOTIONAL_HERO_URL } from '../data/seedData';
import { DeityMotifIcon } from '../components/DeityMotifIcon';
import { getTodayISO } from '../utils/healthLogic';

type DevoTab = 'sankalp' | 'temple' | 'pooja' | 'devotion';

const DAILY_PRAYERS = [
  { title: 'Sri Vishnu Sahasranama Parayana', timing: 'Morning or Evening · 20 mins', note: 'Brings steadiness, calm focus, and peaceful atmosphere at home.' },
  { title: 'Sri Lalitha Sahasranama Stotram', timing: 'Fridays & Auspicious Days · 25 mins', note: 'Traditional devotional chanting celebrating grace and harmony.' },
  { title: 'Hanuman Chalisa', timing: 'Tuesdays & Saturdays · 8 mins', note: 'Inspires inner courage, protection, and quiet resilience.' },
  { title: 'Shirdi Sai Satcharitra (1 Chapter)', timing: 'Thursdays · 15 mins', note: 'Reflective reading grounded in Shraddha (faith) and Saburi (patience).' },
];

export const DevotionalModule: React.FC = () => {
  const {
    userData,
    activeDeityTheme,
    addSankalp,
    toggleSankalpStatus,
    deleteSankalp,
    addTempleVisit,
    toggleTempleChecklistItem,
    togglePoojaItem,
    pushPoojaItemsToShopping,
    addDevotionalJournal,
    triggerPersonalizedNotification,
  } = useMaha();

  const [tab, setTab] = useState<DevoTab>('sankalp');

  // Sankalp form
  const [sTitle, setSTitle] = useState('');
  const [sIntention, setSIntention] = useState('');
  const [sTemple, setSTemple] = useState('');
  const [sDate, setSDate] = useState(getTodayISO());
  const [sNotes, setSNotes] = useState('');

  // Temple Visit form
  const [tName, setTName] = useState('');
  const [tLoc, setTLoc] = useState('');
  const [tDate, setTDate] = useState(getTodayISO());
  const [tTravel, setTTravel] = useState('');

  // Devotional journal form
  const [jTitle, setJTitle] = useState('');
  const [jContent, setJContent] = useState('');

  if (!userData) return null;

  return (
    <div className="space-y-6">
      {/* Serene Devotional Hero */}
      <section className="relative rounded-2xl overflow-hidden border border-[var(--deity-border)] min-h-[190px] flex items-end">
        <img
          src={DEVOTIONAL_HERO_URL}
          alt="South Indian brass oil lamp glowing peacefully with fresh jasmine flowers"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#241815]/90 via-[#241815]/45 to-transparent" />
        <div className="relative z-10 p-6 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-200 font-medium">
              <DeityMotifIcon motif={activeDeityTheme.motif} className="w-4 h-4" />
              <span>
                {activeDeityTheme.teluguDay} ({activeDeityTheme.teluguDayScript}) · {activeDeityTheme.deityName}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white mt-1">
              {activeDeityTheme.greeting}
            </h2>
            <p className="text-xs sm:text-sm text-white/85 mt-1 max-w-xl">
              {activeDeityTheme.blessingQuote}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              triggerPersonalizedNotification('devotional', 'Sandhya Deepam Reminder', {
                poojaName: 'Sandhya Deepam',
              })
            }
            className="px-4 py-2 rounded-xl bg-white/95 text-[#39302D] text-xs font-semibold shrink-0 cursor-pointer"
          >
            Test Sandhya Deepam Alert
          </button>
        </div>
      </section>

      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
        {[
          { id: 'sankalp' as DevoTab, label: 'My Sankalp' },
          { id: 'temple' as DevoTab, label: 'Temple Visit Planner' },
          { id: 'pooja' as DevoTab, label: 'Pooja Planner' },
          { id: 'devotion' as DevoTab, label: 'Daily Devotion & Journal' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium cursor-pointer ${
              tab === item.id
                ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                : 'text-[var(--maha-text-muted)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MY SANKALP */}
      {tab === 'sankalp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!sTitle.trim()) return;
              addSankalp({
                title: sTitle.trim(),
                intention: sIntention.trim() || 'Family peace and wellbeing',
                reason: 'Personal devotion',
                occasion: activeDeityTheme.teluguDay,
                preferredTemple: sTemple.trim() || 'Home Mandir',
                poojaDetails: 'Offer lamp and prayers',
                plannedDate: sDate,
                status: 'pending',
                privateNotes: sNotes.trim(),
              });
              setSTitle('');
              setSIntention('');
              setSNotes('');
            }}
            className="lg:col-span-5 maha-card p-5 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-[var(--deity-accent)]" />
              <h3 className="font-display text-lg font-semibold">Record a Personal Sankalp</h3>
            </div>
            <input
              type="text"
              required
              value={sTitle}
              onChange={(e) => setSTitle(e.target.value)}
              placeholder="Sankalp title (e.g. 5-Week Venkateswara Deepam)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <input
              type="text"
              value={sIntention}
              onChange={(e) => setSIntention(e.target.value)}
              placeholder="Intention / Prayer"
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={sTemple}
                onChange={(e) => setSTemple(e.target.value)}
                placeholder="Preferred Temple"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              />
              <input
                type="date"
                value={sDate}
                onChange={(e) => setSDate(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={sNotes}
              onChange={(e) => setSNotes(e.target.value)}
              placeholder="Private devotional notes..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Save Sankalp &amp; Sync Calendar</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {userData.sankalps.map((s) => (
              <article key={s.id} className="maha-card p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-display text-lg font-semibold">{s.title}</h4>
                    <p className="text-xs text-[var(--maha-text-muted)]">
                      {s.preferredTemple} · Planned {s.plannedDate} · Status:{' '}
                      <strong className="text-[var(--deity-accent)]">{s.status}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSankalpStatus(s.id)}
                      className="px-3 py-1 rounded-lg text-xs font-medium bg-[var(--maha-surface-alt)] hover:bg-[var(--deity-accent-soft)] cursor-pointer"
                    >
                      {s.status === 'completed' ? 'Mark Pending' : 'Mark Fulfilled'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete sankalp ${s.title}`}
                      onClick={() => deleteSankalp(s.id)}
                      className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm">{s.intention}</p>
                {s.privateNotes && (
                  <p className="text-xs text-[var(--maha-text-muted)] pt-2 border-t border-[var(--maha-border)]">
                    Note: {s.privateNotes}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: TEMPLE VISIT PLANNER */}
      {tab === 'temple' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tName.trim()) return;
              addTempleVisit({
                templeName: tName.trim(),
                location: tLoc.trim() || 'India',
                plannedDate: tDate,
                travelNotes: tTravel.trim() || 'Carry traditional attire and water bottles.',
                poojaInfo: 'Archana & Darshan',
                checklist: [
                  { id: 'ck1', item: 'Traditional attire', done: false },
                  { id: 'ck2', item: 'Fruits, coconut & flowers', done: false },
                  { id: 'ck3', item: 'Darshan booking IDs', done: false },
                ],
                completed: false,
              });
              setTName('');
              setTLoc('');
              setTTravel('');
            }}
            className="lg:col-span-4 maha-card p-5 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[var(--deity-accent)]" />
              <h3 className="font-display text-lg font-semibold">Plan Temple Visit</h3>
            </div>
            <input
              type="text"
              required
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="Temple Name (e.g. Tirumala Balaji)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <input
              type="text"
              value={tLoc}
              onChange={(e) => setTLoc(e.target.value)}
              placeholder="City / Address"
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <input
              type="date"
              value={tDate}
              onChange={(e) => setTDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <textarea
              rows={2}
              value={tTravel}
              onChange={(e) => setTTravel(e.target.value)}
              placeholder="Travel notes & timings..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-white text-sm font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              Save Temple Plan
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {userData.templeVisits.map((visit) => (
              <article key={visit.id} className="maha-card p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-display text-lg font-semibold">{visit.templeName}</h4>
                    <p className="text-xs text-[var(--maha-text-muted)]">
                      {visit.location} · Planned <span className="font-mono-num">{visit.plannedDate}</span>
                    </p>
                  </div>
                </div>
                <p className="text-sm">{visit.travelNotes}</p>
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-semibold">Packing &amp; Offering Checklist:</p>
                  {visit.checklist.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleTempleChecklistItem(visit.id, c.id)}
                      className="flex items-center gap-2.5 text-sm cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center ${
                          c.done ? 'bg-[var(--deity-accent)] border-[var(--deity-accent)] text-white' : 'border-[var(--maha-border)]'
                        }`}
                      >
                        {c.done && <Check className="w-3 h-3" />}
                      </span>
                      <span className={c.done ? 'line-through text-[var(--maha-text-muted)]' : ''}>{c.item}</span>
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: POOJA PLANNER */}
      {tab === 'pooja' && (
        <div className="space-y-4">
          {userData.poojaPlans.map((plan) => (
            <article key={plan.id} className="maha-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold">{plan.name}</h3>
                  <p className="text-xs text-[var(--maha-text-muted)]">
                    {plan.date} · {plan.time} · {plan.prepSchedule}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => pushPoojaItemsToShopping(plan)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-white shrink-0 cursor-pointer"
                  style={{ backgroundColor: 'var(--deity-accent)' }}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Add Missing Items to Shopping</span>
                </button>
              </div>
              <p className="text-xs text-[var(--maha-text-muted)]">Family notes: {plan.familyNotes}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {plan.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => togglePoojaItem(plan.id, item.id)}
                    className="p-3 rounded-xl bg-[var(--maha-surface-alt)] flex items-center justify-between text-left cursor-pointer"
                  >
                    <span className={`text-sm ${item.ready ? 'line-through text-[var(--maha-text-muted)]' : ''}`}>
                      {item.name}
                    </span>
                    <span className="text-xs text-[var(--maha-text-muted)]">{item.category}</span>
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 4: DAILY DEVOTION & JOURNAL */}
      {tab === 'devotion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="maha-card p-5 space-y-3">
            <h3 className="font-display text-lg font-semibold">Favorite Prayers &amp; Readings</h3>
            <ul className="divide-y divide-[var(--maha-border)]">
              {DAILY_PRAYERS.map((p) => (
                <li key={p.title} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-semibold text-sm">{p.title}</p>
                  <p className="text-xs text-[var(--deity-accent)] mt-0.5">{p.timing}</p>
                  <p className="text-xs text-[var(--maha-text-muted)] mt-1">{p.note}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="maha-card p-5 space-y-4">
            <h3 className="font-display text-lg font-semibold">Private Devotional Journal</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!jTitle.trim() || !jContent.trim()) return;
                addDevotionalJournal({
                  date: getTodayISO(),
                  title: jTitle.trim(),
                  content: jContent.trim(),
                });
                setJTitle('');
                setJContent('');
              }}
              className="space-y-2.5"
            >
              <input
                type="text"
                required
                value={jTitle}
                onChange={(e) => setJTitle(e.target.value)}
                placeholder="Reflection title"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <textarea
                rows={3}
                required
                value={jContent}
                onChange={(e) => setJContent(e.target.value)}
                placeholder="Write a peaceful prayer note or gratitude reflection..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                Save Journal Entry
              </button>
            </form>

            <div className="divide-y divide-[var(--maha-border)]">
              {userData.devotionalJournal.map((entry) => (
                <div key={entry.id} className="py-3">
                  <p className="text-sm font-semibold">{entry.title}</p>
                  <p className="text-xs text-[var(--maha-text-muted)]">{entry.date}</p>
                  <p className="text-sm mt-1 leading-relaxed">{entry.content}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
