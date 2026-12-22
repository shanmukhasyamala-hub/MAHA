import React, { useState } from 'react';
import { Check, Home, Plus, Receipt, Trash2, Wrench } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { HomeBill, HomeMaintenanceItem, TaskCategory, TaskItem } from '../types/maha';
import { getTodayISO } from '../utils/healthLogic';

const TASK_CATEGORIES: TaskCategory[] = [
  'Household',
  'Personal',
  'Health',
  'Shopping',
  'Family',
  'Devotional',
  'Other',
];

export const TasksHomeModule: React.FC = () => {
  const {
    userData,
    addTask,
    toggleTask,
    deleteTask,
    addHomeBill,
    toggleBillPaid,
    addHomeMaintenance,
    deleteHomeMaintenance,
  } = useMaha();

  const [section, setSection] = useState<'tasks' | 'home'>('tasks');
  const [taskView, setTaskView] = useState<'pending' | 'today' | 'completed' | 'all'>('pending');
  const [catFilter, setCatFilter] = useState<string>('All');

  // Task Form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Household');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [reminderTime, setReminderTime] = useState('18:00');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');
  const [recurring, setRecurring] = useState<TaskItem['recurring']>('none');

  // Bill Form
  const [billTitle, setBillTitle] = useState('');
  const [billType, setBillType] = useState<HomeBill['type']>('Electricity');
  const [billAmount, setBillAmount] = useState(1200);
  const [billDue, setBillDue] = useState(getTodayISO());

  // Maintenance Form
  const [maintTitle, setMaintTitle] = useState('');
  const [maintCat, setMaintCat] = useState<HomeMaintenanceItem['category']>('Appliance');
  const [maintDetail, setMaintDetail] = useState('');
  const [maintPhone, setMaintPhone] = useState('');

  if (!userData) return null;

  const today = getTodayISO();

  const filteredTasks = userData.tasks.filter((t) => {
    if (catFilter !== 'All' && t.category !== catFilter) return false;
    if (taskView === 'pending') return !t.completed;
    if (taskView === 'completed') return t.completed;
    if (taskView === 'today') return t.dueDate === today;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
        <button
          type="button"
          onClick={() => setSection('tasks')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium cursor-pointer ${
            section === 'tasks'
              ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
              : 'text-[var(--maha-text-muted)]'
          }`}
        >
          My Daily Tasks ({userData.tasks.filter((t) => !t.completed).length} pending)
        </button>
        <button
          type="button"
          onClick={() => setSection('home')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium cursor-pointer ${
            section === 'home'
              ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
              : 'text-[var(--maha-text-muted)]'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Home Management (Bills, Appliances &amp; Contacts)</span>
        </button>
      </div>

      {section === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) return;
              addTask({
                title: title.trim(),
                category,
                dueDate,
                reminderTime: reminderTime || undefined,
                priority,
                recurring,
                completed: false,
              });
              setTitle('');
            }}
            className="lg:col-span-4 maha-card p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-lg font-semibold">Add New Task</h2>
            <div>
              <label htmlFor="task-title" className="block text-xs font-medium mb-1">Task Title *</label>
              <input
                id="task-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Iron school uniforms"
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="task-cat" className="block text-xs font-medium mb-1">Category</label>
                <select
                  id="task-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
                >
                  {TASK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="task-prio" className="block text-xs font-medium mb-1">Priority</label>
                <select
                  id="task-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label htmlFor="task-date" className="block text-xs font-medium mb-1">Due Date</label>
                <input
                  id="task-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
                />
              </div>
              <div>
                <label htmlFor="task-time" className="block text-xs font-medium mb-1">Reminder</label>
                <input
                  id="task-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
                />
              </div>
            </div>
            <div>
              <label htmlFor="task-rec" className="block text-xs font-medium mb-1">Repeat</label>
              <select
                id="task-rec"
                value={recurring}
                onChange={(e) => setRecurring(e.target.value as TaskItem['recurring'])}
                className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              >
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Save Task</span>
            </button>
          </form>

          <section className="lg:col-span-8 maha-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--maha-surface-alt)]">
                {(['pending', 'today', 'completed', 'all'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setTaskView(v)}
                    className={`px-3 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                      taskView === v ? 'bg-[var(--maha-surface)] shadow-xs' : 'text-[var(--maha-text-muted)]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <select
                aria-label="Filter tasks by category"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              >
                <option value="All">All Categories</option>
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {filteredTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--maha-text-muted)]">
                No tasks in this view.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--maha-border)]">
                {filteredTasks.map((task) => (
                  <li key={task.id} className="py-3.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="flex items-start gap-3 text-left min-w-0 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          task.completed
                            ? 'bg-[var(--deity-accent)] border-[var(--deity-accent)] text-white'
                            : 'border-[var(--maha-border)]'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium ${task.completed ? 'line-through text-[var(--maha-text-muted)]' : ''}`}>
                          {task.title}
                        </p>
                        <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                          {task.category} · Due {task.dueDate}
                          {task.reminderTime ? ` · ${task.reminderTime}` : ''}
                          {task.recurring !== 'none' ? ` · Repeats ${task.recurring}` : ''} · Priority: {task.priority}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete task ${task.title}`}
                      onClick={() => deleteTask(task.id)}
                      className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {section === 'home' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Utility Bills */}
          <section className="maha-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[var(--deity-accent)]" />
              <h2 className="font-display text-lg font-semibold">Utility &amp; Home Bill Reminders</h2>
            </div>
            <p className="text-xs text-[var(--maha-text-muted)]">
              Marking a bill Paid automatically records it as an expense in My Money.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!billTitle.trim()) return;
                addHomeBill({
                  title: billTitle.trim(),
                  type: billType,
                  amount: Number(billAmount) || 0,
                  dueDate: billDue,
                  paid: false,
                });
                setBillTitle('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              <input
                type="text"
                required
                value={billTitle}
                onChange={(e) => setBillTitle(e.target.value)}
                placeholder="Bill title (e.g. Water Tanker)"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <select
                value={billType}
                onChange={(e) => setBillType(e.target.value as HomeBill['type'])}
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              >
                {['Electricity', 'Water', 'Gas Cylinder', 'Internet', 'Maintenance', 'Other'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={billAmount}
                onChange={(e) => setBillAmount(Number(e.target.value))}
                placeholder="Amount (₹)"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm font-mono-num"
              />
              <input
                type="date"
                value={billDue}
                onChange={(e) => setBillDue(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-2 rounded-xl text-white text-xs font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                Add Bill Reminder
              </button>
            </form>

            <ul className="divide-y divide-[var(--maha-border)]">
              {userData.homeBills.map((bill) => (
                <li key={bill.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className={`text-sm font-medium ${bill.paid ? 'line-through text-[var(--maha-text-muted)]' : ''}`}>
                      {bill.title}
                    </p>
                    <p className="text-xs text-[var(--maha-text-muted)]">
                      {bill.type} · Due {bill.dueDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-sm font-semibold">
                      ₹{bill.amount.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBillPaid(bill.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                        bill.paid
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                      }`}
                    >
                      {bill.paid ? 'Paid' : 'Mark Paid'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Appliance Maintenance, Cleaning & Service Contacts */}
          <section className="maha-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-[var(--deity-accent)]" />
              <h2 className="font-display text-lg font-semibold">Appliances, Cleaning &amp; Service Contacts</h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!maintTitle.trim()) return;
                addHomeMaintenance({
                  title: maintTitle.trim(),
                  category: maintCat,
                  scheduleOrDetail: maintDetail.trim() || 'As needed',
                  contactPhone: maintPhone.trim() || undefined,
                });
                setMaintTitle('');
                setMaintDetail('');
                setMaintPhone('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              <input
                type="text"
                required
                value={maintTitle}
                onChange={(e) => setMaintTitle(e.target.value)}
                placeholder="Item or Service Contact"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <select
                value={maintCat}
                onChange={(e) => setMaintCat(e.target.value as HomeMaintenanceItem['category'])}
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              >
                {['Appliance', 'Cleaning', 'Laundry', 'Inventory', 'Service Contact'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={maintDetail}
                onChange={(e) => setMaintDetail(e.target.value)}
                placeholder="Schedule or detail (e.g. Every 6 months)"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <input
                type="tel"
                value={maintPhone}
                onChange={(e) => setMaintPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-2 rounded-xl text-white text-xs font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                Add to Home Hub
              </button>
            </form>

            <ul className="divide-y divide-[var(--maha-border)]">
              {userData.homeMaintenance.map((m) => (
                <li key={m.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{m.title}</p>
                    <p className="text-xs text-[var(--maha-text-muted)]">
                      {m.category} · {m.scheduleOrDetail}
                      {m.contactPhone ? ` · ${m.contactPhone}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${m.title}`}
                    onClick={() => deleteHomeMaintenance(m.id)}
                    className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};
