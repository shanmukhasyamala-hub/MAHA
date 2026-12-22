import React, { useMemo, useState } from 'react';
import { PiggyBank, Plus, Trash2, Wallet } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMaha } from '../context/MahaContext';
import type { ExpenseItem } from '../types/maha';
import { getTodayISO } from '../utils/healthLogic';

const EXPENSE_CATEGORIES: ExpenseItem['category'][] = [
  'Groceries',
  'Bills',
  'Health',
  'Household',
  'Family',
  'Devotional',
  'Personal',
  'Salary',
  'Other',
];

export const MoneyModule: React.FC = () => {
  const { userData, addExpense, deleteExpense, addSavingsGoal, updateSavingsGoal, updatePreferences } = useMaha();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState<ExpenseItem['category']>('Groceries');
  const [amount, setAmount] = useState(500);
  const [date, setDate] = useState(getTodayISO());

  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState(20000);

  const metrics = useMemo(() => {
    const list = userData?.expenses ?? [];
    const totalIncome = list.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const totalExpense = list.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    const byCat: Record<string, number> = {};
    list
      .filter((e) => e.type === 'expense')
      .forEach((e) => {
        byCat[e.category] = (byCat[e.category] || 0) + e.amount;
      });
    const chartData = Object.entries(byCat).map(([name, value]) => ({ name, value }));
    return { totalIncome, totalExpense, balance: totalIncome - totalExpense, chartData };
  }, [userData?.expenses]);

  if (!userData) return null;

  const budget = userData.profile.preferences.monthlyBudget;
  const budgetPct = budget > 0 ? Math.min(100, Math.round((metrics.totalExpense / budget) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="maha-card p-5">
          <p className="text-xs text-[var(--maha-text-muted)]">Total Income</p>
          <p className="text-2xl font-semibold font-mono-num mt-1 text-emerald-700 dark:text-emerald-400">
            ₹{metrics.totalIncome.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="maha-card p-5">
          <p className="text-xs text-[var(--maha-text-muted)]">Monthly Expenses</p>
          <p className="text-2xl font-semibold font-mono-num mt-1">
            ₹{metrics.totalExpense.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="maha-card p-5">
          <p className="text-xs text-[var(--maha-text-muted)]">Net Balance</p>
          <p className="text-2xl font-semibold font-mono-num mt-1 text-[var(--deity-accent)]">
            ₹{metrics.balance.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="maha-card p-5">
          <div className="flex items-center justify-between text-xs text-[var(--maha-text-muted)]">
            <span>Monthly Budget</span>
            <span className="font-mono-num">{budgetPct}% used</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-sm font-mono-num">₹</span>
            <input
              type="number"
              aria-label="Monthly budget"
              value={budget}
              onChange={(e) => updatePreferences({ monthlyBudget: Math.max(1000, Number(e.target.value)) })}
              className="w-full px-2 py-1 rounded-lg bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm font-mono-num font-semibold"
            />
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-[var(--maha-surface-alt)] overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${budgetPct}%`, backgroundColor: 'var(--deity-accent)' }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Record Transaction */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || amount <= 0) return;
            addExpense({
              date,
              title: title.trim(),
              type,
              category,
              amount: Number(amount),
            });
            setTitle('');
          }}
          className="lg:col-span-5 maha-card p-5 space-y-3 h-fit"
        >
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[var(--deity-accent)]" />
            <h2 className="font-display text-lg font-semibold">Record Income or Expense</h2>
          </div>
          <p className="text-xs text-[var(--maha-text-muted)]">
            Private manual household ledger — no bank linking required.
          </p>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--maha-surface-alt)]">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                  type === t ? 'bg-[var(--maha-surface)] shadow-xs' : 'text-[var(--maha-text-muted)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Description (e.g. Fresh Fruits & Milk)"
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              required
              min={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              placeholder="Amount ₹"
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm font-mono-num"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseItem['category'])}
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            <Plus className="w-4 h-4" />
            <span>Save Entry</span>
          </button>
        </form>

        {/* Spending Breakdown Chart & Recent Ledger */}
        <section className="lg:col-span-7 space-y-5">
          <div className="maha-card p-5">
            <h3 className="font-display text-base font-semibold mb-3">Spending by Category (₹)</h3>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="var(--deity-accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="maha-card p-5">
            <h3 className="font-display text-base font-semibold mb-3">Recent Transactions</h3>
            <ul className="divide-y divide-[var(--maha-border)] max-h-64 overflow-y-auto">
              {userData.expenses.map((exp) => (
                <li key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{exp.title}</p>
                    <p className="text-xs text-[var(--maha-text-muted)]">
                      {exp.category} · {exp.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono-num text-sm font-semibold ${
                        exp.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : ''
                      }`}
                    >
                      {exp.type === 'income' ? '+' : '-'}₹{exp.amount.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete ${exp.title}`}
                      onClick={() => deleteExpense(exp.id)}
                      className="p-1 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Savings Goals */}
      <section className="maha-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-[var(--deity-accent)]" />
            <h3 className="font-display text-lg font-semibold">Family Savings Goals</h3>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!goalTitle.trim()) return;
              addSavingsGoal({
                title: goalTitle.trim(),
                targetAmount: Number(goalTarget) || 10000,
                savedAmount: 0,
                targetDate: getTodayISO(),
              });
              setGoalTitle('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="New goal (e.g. Gold Coin)"
              className="px-3 py-1.5 rounded-lg bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
            />
            <input
              type="number"
              value={goalTarget}
              onChange={(e) => setGoalTarget(Number(e.target.value))}
              className="w-28 px-3 py-1.5 rounded-lg bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs font-mono-num"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-white cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              Add Goal
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {userData.savingsGoals.map((goal) => {
            const pct = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
            return (
              <div key={goal.id} className="p-4 rounded-xl bg-[var(--maha-surface-alt)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm">{goal.title}</p>
                  <span className="font-mono-num text-xs text-[var(--deity-accent)] font-semibold">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--maha-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: 'var(--deity-accent)' }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--maha-text-muted)]">
                  <span className="font-mono-num">
                    ₹{goal.savedAmount.toLocaleString('en-IN')} / ₹{goal.targetAmount.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateSavingsGoal(goal.id, Math.min(goal.targetAmount, goal.savedAmount + 1000))}
                    className="font-medium text-[var(--deity-accent)] hover:underline cursor-pointer"
                  >
                    +₹1,000 saved
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
