import React, { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Download, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { CalendarCategory, CalendarEvent } from '../types/maha';
import { buildGoogleCalendarUrl, buildICSContent, getTodayISO } from '../utils/healthLogic';

const CATEGORIES: CalendarCategory[] = [
  'Birthday',
  'Anniversary',
  'Festival',
  'Pooja',
  'Ceremony',
  'Family Gathering',
  'Doctor Appointment',
  'Personal',
];

const CATEGORY_COLORS: Record<CalendarCategory, string> = {
  Birthday: '#BD5576',
  Anniversary: '#C2185B',
  Festival: '#D97706',
  Pooja: '#7B5012',
  Ceremony: '#5B2A86',
  'Family Gathering': '#2E7D32',
  'Doctor Appointment': '#2C4A6F',
  Personal: '#765D50',
};

export const CalendarModule: React.FC = () => {
  const { userData, addCalendarEvent, updateCalendarEvent, deleteCalendarEvent } = useMaha();
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [time, setTime] = useState('09:00');
  const [category, setCategory] = useState<CalendarCategory>('Personal');
  const [recurring, setRecurring] = useState<CalendarEvent['recurring']>('none');
  const [notes, setNotes] = useState('');
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [correctedDate, setCorrectedDate] = useState('');

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const monthCells = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < startOffset; i++) cells.push({ iso: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, dayNum: d });
    }
    return cells;
  }, [year, month]);

  const weekDates = useMemo(() => {
    const base = new Date(`${selectedDate}T00:00:00`);
    const dayOfWeek = base.getDay();
    const start = new Date(base);
    start.setDate(base.getDate() - dayOfWeek);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return getTodayISO(d);
    });
  }, [selectedDate]);

  if (!userData) return null;

  const eventsByDate = (iso: string) =>
    userData.calendarEvents.filter((ev) => {
      if (ev.date === iso) return true;
      if (ev.recurring === 'yearly' && ev.date.slice(5) === iso.slice(5)) return true;
      return false;
    });

  const downloadICS = (ev: CalendarEvent) => {
    const content = buildICSContent(ev);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ev.title.replace(/\s+/g, '_')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent({
      title: title.trim(),
      date,
      time: time || undefined,
      category,
      recurring,
      notes: notes.trim() || undefined,
    });
    setTitle('');
    setNotes('');
    setShowForm(false);
  };

  const selectedDayEvents = eventsByDate(selectedDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
            {(['month', 'week', 'day'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  viewMode === m
                    ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                    : 'text-[var(--maha-text-muted)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursorDate(new Date(year, month - 1, 1))}
              className="p-2 rounded-lg border border-[var(--maha-border)] bg-[var(--maha-surface)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-sm font-semibold font-display">
              {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursorDate(new Date(year, month + 1, 1))}
              className="p-2 rounded-lg border border-[var(--maha-border)] bg-[var(--maha-surface)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDate(selectedDate);
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white cursor-pointer"
          style={{ backgroundColor: 'var(--deity-accent)' }}
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Add Event</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="maha-card p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">Add Calendar Event</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title (e.g. Ugadi Pooja, Amma Birthday)"
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CalendarCategory)}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={recurring}
              onChange={(e) => setRecurring(e.target.value as CalendarEvent['recurring'])}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            >
              <option value="none">One-time</option>
              <option value="yearly">Repeats Yearly</option>
              <option value="monthly">Repeats Monthly</option>
            </select>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-xs rounded-lg border border-[var(--maha-border)] cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer" style={{ backgroundColor: 'var(--deity-accent)' }}>
              Save Event
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 maha-card p-5">
          {viewMode === 'month' && (
            <>
              <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-medium text-[var(--maha-text-muted)]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthCells.map((cell, idx) => {
                  if (!cell.iso) return <div key={idx} className="h-16 sm:h-20" />;
                  const evs = eventsByDate(cell.iso);
                  const isSelected = cell.iso === selectedDate;
                  const isToday = cell.iso === getTodayISO();
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDate(cell.iso!)}
                      className={`h-16 sm:h-20 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)]'
                          : isToday
                          ? 'border-[var(--deity-secondary)] bg-[var(--maha-surface-alt)]'
                          : 'border-[var(--maha-border)] hover:bg-[var(--maha-surface-alt)]'
                      }`}
                    >
                      <span className="text-xs font-mono-num font-semibold">{cell.dayNum}</span>
                      <div className="space-y-0.5 overflow-hidden">
                        {evs.slice(0, 2).map((ev) => (
                          <div
                            key={ev.id}
                            className="text-[10px] leading-tight truncate font-medium"
                            style={{ color: CATEGORY_COLORS[ev.category] }}
                          >
                            {ev.title}
                          </div>
                        ))}
                        {evs.length > 2 && (
                          <span className="text-[10px] text-[var(--maha-text-muted)]">+{evs.length - 2} more</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {viewMode === 'week' && (
            <div className="space-y-2.5">
              {weekDates.map((iso) => {
                const evs = eventsByDate(iso);
                return (
                  <div
                    key={iso}
                    onClick={() => setSelectedDate(iso)}
                    className={`p-3.5 rounded-xl border cursor-pointer ${
                      iso === selectedDate ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)]/50' : 'border-[var(--maha-border)]'
                    }`}
                  >
                    <p className="text-xs font-mono-num font-semibold">{iso}</p>
                    {evs.length === 0 ? (
                      <p className="text-xs text-[var(--maha-text-muted)] mt-1">Open day</p>
                    ) : (
                      <div className="mt-1.5 space-y-1">
                        {evs.map((ev) => (
                          <p key={ev.id} className="text-sm font-medium">
                            {ev.time ? `${ev.time} · ` : ''}
                            {ev.title}{' '}
                            <span className="text-xs text-[var(--maha-text-muted)]">({ev.category})</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'day' && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold">Schedule for {selectedDate}</h3>
              {selectedDayEvents.length === 0 ? (
                <p className="text-sm text-[var(--maha-text-muted)]">No events scheduled on this day.</p>
              ) : (
                selectedDayEvents.map((ev) => (
                  <div key={ev.id} className="p-4 rounded-xl bg-[var(--maha-surface-alt)]">
                    <p className="font-semibold text-sm">{ev.title}</p>
                    <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                      {ev.category} {ev.time ? `· ${ev.time}` : ''}
                    </p>
                    {ev.notes && <p className="text-xs mt-1.5">{ev.notes}</p>}
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        {/* Right Panel: Selected Day & Upcoming All Events with Export + Festival Date Correction */}
        <section className="lg:col-span-4 space-y-4">
          <div className="maha-card p-5 space-y-3">
            <h3 className="font-display text-base font-semibold">
              Events on <span className="font-mono-num">{selectedDate}</span>
            </h3>
            {selectedDayEvents.length === 0 ? (
              <p className="text-xs text-[var(--maha-text-muted)]">Nothing scheduled on this date.</p>
            ) : (
              selectedDayEvents.map((ev) => (
                <div key={ev.id} className="p-3 rounded-xl bg-[var(--maha-surface-alt)] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{ev.title}</p>
                      <p className="text-xs" style={{ color: CATEGORY_COLORS[ev.category] }}>
                        {ev.category} {ev.time ? `· ${ev.time}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${ev.title}`}
                      onClick={() => deleteCalendarEvent(ev.id)}
                      className="p-1 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {ev.notes && <p className="text-xs text-[var(--maha-text-muted)]">{ev.notes}</p>}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => downloadICS(ev)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--deity-accent)] hover:underline cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>.ICS</span>
                    </button>
                    <a
                      href={buildGoogleCalendarUrl(ev)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--deity-accent)] hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Google Calendar</span>
                    </a>
                    {ev.isRegionalFestival && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDateId(ev.id);
                          setCorrectedDate(ev.date);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--maha-text-muted)] hover:underline cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Adjust Panchangam Date</span>
                      </button>
                    )}
                  </div>
                  {editingDateId === ev.id && (
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="date"
                        value={correctedDate}
                        onChange={(e) => setCorrectedDate(e.target.value)}
                        className="px-2 py-1 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateCalendarEvent(ev.id, { date: correctedDate });
                          setEditingDateId(null);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--deity-accent)' }}
                      >
                        Update
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="maha-card p-5 space-y-2.5">
            <h3 className="font-display text-base font-semibold">All Upcoming &amp; Synced Events</h3>
            <ul className="divide-y divide-[var(--maha-border)] max-h-72 overflow-y-auto">
              {[...userData.calendarEvents]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((ev) => (
                  <li key={ev.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedDate(ev.date)}
                      className="text-left min-w-0 hover:underline cursor-pointer"
                    >
                      <span className="font-medium block truncate">{ev.title}</span>
                      <span className="text-[var(--maha-text-muted)]">{ev.category}</span>
                    </button>
                    <span className="font-mono-num text-[var(--deity-accent)] shrink-0">{ev.date}</span>
                  </li>
                ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};
