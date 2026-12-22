import React, { useEffect, useState } from 'react';
import { Activity, Pause, Play, Plus, RotateCcw, ShieldAlert, Wind } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMaha } from '../context/MahaContext';
import { getTodayISO } from '../utils/healthLogic';

type FitnessTab = 'walking' | 'exercises' | 'yoga';

const EXERCISES = [
  {
    id: 'ex-1',
    name: 'Gentle Morning Neck & Shoulder Release',
    category: 'Stretching · Beginner',
    duration: '6 mins',
    reps: '8 slow circles each side',
    steps: [
      'Sit comfortably with a tall spine and relaxed jaw.',
      'Inhale and gently roll shoulders upward, then exhale dropping them down and back.',
      'Tilt ear gently toward shoulder for 3 calm breaths on each side.',
    ],
    precaution: 'Move slowly without forcing range of motion; pause if you feel any neck dizziness.',
  },
  {
    id: 'ex-2',
    name: 'Wall Push-Ups for Upper Body & Bone Support',
    category: 'Strength · Low-Impact',
    duration: '8 mins',
    reps: '2 sets × 10 reps',
    steps: [
      'Stand an arm’s length from a sturdy wall with palms flat at shoulder height.',
      'Inhale while bending elbows smoothly toward the wall; exhale pressing back steadily.',
    ],
    precaution: 'Keep wrists comfortable and core gently engaged; stop if shoulders ache.',
  },
  {
    id: 'ex-3',
    name: 'Heel-to-Toe Balance Walk',
    category: 'Balance · Everyday Stability',
    duration: '5 mins',
    reps: '12 steady steps × 2',
    steps: [
      'Walk near a kitchen counter or wall for light fingertip support if needed.',
      'Place the heel of one foot directly ahead of the toes of the other with calm gaze forward.',
    ],
    precaution: 'Practice barefoot or in non-slip footwear near a stable support.',
  },
  {
    id: 'ex-4',
    name: 'Chair Sit-to-Stand Leg Strength',
    category: 'Strength & Mobility',
    duration: '7 mins',
    reps: '2 sets × 10 reps',
    steps: [
      'Sit at the front half of a sturdy dining chair with feet hip-width apart.',
      'Press through heels to stand tall, then lower slowly with control.',
    ],
    precaution: 'Keep knees aligned over toes and avoid dropping suddenly onto the seat.',
  },
];

const YOGA_SESSIONS = [
  {
    id: 'yoga-1',
    title: 'Anulom Vilom (Alternate Nostril Breathing)',
    category: 'Pranayama · Calm Mind',
    durationSec: 300,
    guidance: 'Inhale gently through left nostril (4 counts), exhale slowly through right (6 counts). Repeat smoothly without strain.',
  },
  {
    id: 'yoga-2',
    title: 'Morning Surya Gentle Stretch',
    category: 'Beginner Yoga',
    durationSec: 600,
    guidance: 'Flow slowly between Tadasana, upward arm stretch, half-forward fold, and seated spinal twist.',
  },
  {
    id: 'yoga-3',
    title: 'Evening Stress & Sleep Wind-Down Meditation',
    category: 'Guided Meditation',
    durationSec: 480,
    guidance: 'Rest hands on lap, soften shoulders, notice 10 natural breaths, and mentally release the day with gratitude.',
  },
];

export const FitnessYogaModule: React.FC = () => {
  const { userData, addFitnessLog } = useMaha();
  const [tab, setTab] = useState<FitnessTab>('walking');
  const [stepsInput, setStepsInput] = useState(2500);
  const [durationInput, setDurationInput] = useState(25);
  const [notesInput, setNotesInput] = useState('');

  // Yoga Interactive Timer
  const [selectedSession, setSelectedSession] = useState(YOGA_SESSIONS[0]);
  const [remainingSec, setRemainingSec] = useState(YOGA_SESSIONS[0].durationSec);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  if (!userData) return null;

  const today = getTodayISO();
  const chartData = [...userData.fitnessLogs]
    .filter((f) => f.steps > 0)
    .slice(0, 7)
    .reverse()
    .map((f) => ({ date: f.date.slice(5), steps: f.steps }));

  const todaySteps = userData.fitnessLogs
    .filter((f) => f.date === today)
    .reduce((sum, f) => sum + f.steps, 0);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
        {[
          { id: 'walking' as FitnessTab, label: 'Walking Tracker' },
          { id: 'exercises' as FitnessTab, label: 'Exercise Library' },
          { id: 'yoga' as FitnessTab, label: 'Yoga & Meditation Studio' },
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

      {tab === 'walking' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 maha-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-[var(--deity-accent)]" />
              <h2 className="font-display text-lg font-semibold">Log Your Walk</h2>
            </div>
            <p className="text-xs text-[var(--maha-text-muted)]">
              Enter your walk manually or from your phone/watch step count. Never fabricated automatically.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (stepsInput <= 0) return;
                addFitnessLog({
                  date: today,
                  steps: Number(stepsInput),
                  distanceKm: Number((stepsInput * 0.0007).toFixed(2)),
                  durationMin: Number(durationInput) || 20,
                  activityType: 'walking',
                  notes: notesInput.trim() || undefined,
                });
                setNotesInput('');
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="walk-steps" className="block text-xs font-medium mb-1">Steps</label>
                  <input
                    id="walk-steps"
                    type="number"
                    min={100}
                    value={stepsInput}
                    onChange={(e) => setStepsInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="walk-min" className="block text-xs font-medium mb-1">Duration (mins)</label>
                  <input
                    id="walk-min"
                    type="number"
                    min={5}
                    value={durationInput}
                    onChange={(e) => setDurationInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm font-mono-num"
                  />
                </div>
              </div>
              <input
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Notes (e.g. Morning terrace walk)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                <Plus className="w-4 h-4" />
                <span>Add Walking Entry</span>
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 maha-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">Weekly Walking Progress</h3>
                <p className="text-xs text-[var(--maha-text-muted)]">
                  Today: <strong className="font-mono-num text-[var(--maha-text)]">{todaySteps.toLocaleString('en-IN')}</strong> /{' '}
                  {userData.profile.preferences.dailyStepGoal.toLocaleString('en-IN')} steps
                </p>
              </div>
              <span className="text-xs font-mono-num text-[var(--deity-accent)] font-semibold">
                ~{(todaySteps * 0.0007).toFixed(1)} km today
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="steps" fill="var(--deity-accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {tab === 'exercises' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[var(--maha-surface-alt)] text-xs text-[var(--maha-text-muted)] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-[var(--deity-accent)] shrink-0 mt-0.5" />
            <span>
              General beginner movement education only. Listen to your body and consult your doctor or physiotherapist before starting new exercises if you have joint or medical concerns.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {EXERCISES.map((ex) => (
              <article key={ex.id} className="maha-card p-5 space-y-3">
                <div>
                  <p className="text-xs font-medium text-[var(--deity-accent)]">
                    {ex.category} · {ex.duration} · {ex.reps}
                  </p>
                  <h3 className="font-display text-lg font-semibold mt-0.5">{ex.name}</h3>
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-sm text-[var(--maha-text)]">
                  {ex.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
                <p className="text-xs text-[var(--maha-text-muted)] pt-2 border-t border-[var(--maha-border)]">
                  Safety note: {ex.precaution}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'yoga' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {YOGA_SESSIONS.map((sess) => {
              const active = selectedSession.id === sess.id;
              return (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSelectedSession(sess);
                    setRemainingSec(sess.durationSec);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)]'
                      : 'border-[var(--maha-border)] bg-[var(--maha-surface)]'
                  }`}
                >
                  <p className="text-xs text-[var(--deity-accent-strong)] font-medium">
                    {sess.category} · {Math.round(sess.durationSec / 60)} mins
                  </p>
                  <h3 className="font-display text-base font-semibold mt-0.5">{sess.title}</h3>
                </button>
              );
            })}
          </div>

          <section className="lg:col-span-7 deity-banner rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center justify-center space-y-5">
            <Wind className="w-7 h-7 text-[var(--deity-accent)]" />
            <div>
              <p className="text-xs font-medium text-[var(--deity-accent-strong)]">{selectedSession.category}</p>
              <h3 className="font-display text-2xl font-semibold mt-1">{selectedSession.title}</h3>
              <p className="text-sm text-[var(--maha-text-muted)] mt-2 max-w-md mx-auto leading-relaxed">
                {selectedSession.guidance}
              </p>
            </div>

            <div className="text-5xl font-mono-num font-semibold text-[var(--maha-text)] py-2">
              {formatTimer(remainingSec)}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause' : 'Start Session'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setRemainingSec(selectedSession.durationSec);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--maha-border)] bg-[var(--maha-surface)] text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  addFitnessLog({
                    date: today,
                    steps: 0,
                    distanceKm: 0,
                    durationMin: Math.max(1, Math.round(selectedSession.durationSec / 60)),
                    activityType: 'yoga',
                    notes: selectedSession.title,
                  });
                }}
                className="px-4 py-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs font-medium cursor-pointer"
              >
                Log Completed
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
