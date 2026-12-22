import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Mic,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMaha } from '../context/MahaContext';
import { HEALTHY_MEAL_URL } from '../data/seedData';
import { useVoiceAssistant } from '../hooks/useVoice';
import { estimateFoodNutritionWithAI } from '../services/geminiService';
import type { FoodLog } from '../types/maha';
import { evaluateFoodSuitability, getTodayISO } from '../utils/healthLogic';

type FoodTab = 'log' | 'checker' | 'recipes';

export const FoodNutritionModule: React.FC = () => {
  const {
    userData,
    geminiKey,
    setActiveModule,
    addFoodLog,
    deleteFoodLog,
    addRecipeToShopping,
    pushToast,
  } = useMaha();

  const [tab, setTab] = useState<FoodTab>('log');
  const [mealType, setMealType] = useState<FoodLog['mealType']>('lunch');
  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState('1 bowl');
  const [calories, setCalories] = useState(300);
  const [protein, setProtein] = useState(10);
  const [carbs, setCarbs] = useState(42);
  const [fat, setFat] = useState(8);
  const [fibre, setFibre] = useState(5);
  const [photoPreview, setPhotoPreview] = useState<{ dataUrl: string; base64: string; mimeType: string } | null>(null);
  const [estimating, setEstimating] = useState(false);

  // Suitability checker
  const [checkQuery, setCheckQuery] = useState('');
  const [checkResult, setCheckResult] = useState<ReturnType<typeof evaluateFoodSuitability> | null>(null);

  // Recipe filters
  const [dietFilter, setDietFilter] = useState<'All' | 'Veg' | 'Non-Veg'>('All');
  const [mealFilter, setMealFilter] = useState<'All' | 'Breakfast' | 'Lunch' | 'Dinner'>('All');

  const voice = useVoiceAssistant();
  const today = getTodayISO();

  const todayStats = useMemo(() => {
    const logs = (userData?.foodLogs ?? []).filter((f) => f.date === today);
    return {
      logs,
      calories: logs.reduce((s, f) => s + f.calories, 0),
      protein: logs.reduce((s, f) => s + f.protein, 0),
      carbs: logs.reduce((s, f) => s + f.carbs, 0),
      fat: logs.reduce((s, f) => s + f.fat, 0),
      fibre: logs.reduce((s, f) => s + f.fibre, 0),
    };
  }, [today, userData?.foodLogs]);

  if (!userData) return null;

  const macroChartData = [
    { name: 'Protein (g)', value: todayStats.protein },
    { name: 'Carbs (g)', value: todayStats.carbs },
    { name: 'Fat (g)', value: todayStats.fat },
    { name: 'Fibre (g)', value: todayStats.fibre },
  ];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setPhotoPreview({ dataUrl, base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.readAsDataURL(file);
  };

  const handleAIEstimate = async () => {
    if (!foodName.trim() && !photoPreview) return;
    if (!geminiKey) {
      pushToast(
        'Gemini API Key Needed',
        'Please save your personal Gemini API key in Settings → AI Companion to estimate meal nutrition.',
        'warning'
      );
      setActiveModule('settings');
      return;
    }
    setEstimating(true);
    try {
      const est = await estimateFoodNutritionWithAI({
        apiKey: geminiKey,
        description: foodName.trim() || 'Indian homemade meal',
        quantity,
        imageBase64: photoPreview?.base64,
        imageMimeType: photoPreview?.mimeType,
      });
      setFoodName(est.foodName);
      setCalories(est.calories);
      setProtein(est.protein);
      setCarbs(est.carbs);
      setFat(est.fat);
      setFibre(est.fibre);
      pushToast('Approximate Estimate Ready', 'Review the approximate nutrition values and save your meal.', 'success');
    } catch (err) {
      pushToast('Estimate Failed', err instanceof Error ? err.message : 'Unable to estimate nutrition.', 'warning');
    } finally {
      setEstimating(false);
    }
  };

  const handleLogMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim()) return;
    addFoodLog({
      date: today,
      mealType,
      foodName: foodName.trim(),
      quantity: quantity.trim() || '1 serving',
      calories: Number(calories) || 0,
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fat: Number(fat) || 0,
      fibre: Number(fibre) || 0,
      isApproximate: true,
      photoDataUrl: photoPreview?.dataUrl,
    });
    setFoodName('');
    setPhotoPreview(null);
  };

  const filteredRecipes = userData.recipes.filter(
    (r) =>
      (dietFilter === 'All' || r.diet === dietFilter) &&
      (mealFilter === 'All' || r.mealType === mealFilter)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
        {[
          { id: 'log' as FoodTab, label: "Today's Meals & Nutrition" },
          { id: 'checker' as FoodTab, label: 'Is This Food Suitable for Me?' },
          { id: 'recipes' as FoodTab, label: 'Indian Recipe Library' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                : 'text-[var(--maha-text-muted)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'log' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Meal Logger Form */}
          <section className="lg:col-span-6 maha-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Log a Meal or Snack</h2>
              <span className="text-xs text-[var(--maha-text-muted)]">All estimates approximate</span>
            </div>

            <form onSubmit={handleLogMeal} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="meal-type" className="block text-xs font-medium mb-1">Meal Time</label>
                  <select
                    id="meal-type"
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value as FoodLog['mealType'])}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="mid-morning">Mid-morning Snack</option>
                    <option value="lunch">Lunch</option>
                    <option value="evening-snack">Evening Snack</option>
                    <option value="dinner">Dinner</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="meal-qty" className="block text-xs font-medium mb-1">Serving / Quantity</label>
                  <input
                    id="meal-qty"
                    type="text"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 2 idlis + 1 cup sambar"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="meal-name" className="block text-xs font-medium mb-1">Food Name</label>
                <div className="flex gap-2">
                  <input
                    id="meal-name"
                    type="text"
                    required
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="e.g. Ragi Dosa with Coconut Chutney"
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                  />
                  <button
                    type="button"
                    aria-label="Dictate food by voice"
                    onClick={() => voice.startListening('en-IN', (txt) => setFoodName(txt))}
                    className="px-3 rounded-xl border border-[var(--maha-border)] hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                  >
                    <Mic className="w-4 h-4 text-[var(--deity-accent)]" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--maha-border)] text-xs cursor-pointer hover:bg-[var(--maha-surface-alt)]">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{photoPreview ? 'Photo Attached' : 'Add Meal Photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>

                <button
                  type="button"
                  disabled={estimating}
                  onClick={() => void handleAIEstimate()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)] cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{estimating ? 'Estimating...' : 'Estimate Macros (AI)'}</span>
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'kcal', val: calories, set: setCalories },
                  { label: 'Prot g', val: protein, set: setProtein },
                  { label: 'Carb g', val: carbs, set: setCarbs },
                  { label: 'Fat g', val: fat, set: setFat },
                  { label: 'Fibre g', val: fibre, set: setFibre },
                ].map((f) => (
                  <div key={f.label}>
                    <label className="block text-[11px] text-[var(--maha-text-muted)] mb-1">{f.label}</label>
                    <input
                      type="number"
                      min={0}
                      value={f.val}
                      onChange={(e) => f.set(Number(e.target.value))}
                      className="w-full px-2 py-1.5 rounded-lg bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs font-mono-num"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--deity-accent)' }}
              >
                <Plus className="w-4 h-4" />
                <span>Log Meal</span>
              </button>
            </form>
          </section>

          {/* Daily Nutrition Summary & Chart */}
          <section className="lg:col-span-6 space-y-5">
            <div className="maha-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold">Today&apos;s Nutrition (Approximate)</h3>
                <span className="font-mono-num text-sm font-semibold text-[var(--deity-accent)]">
                  {todayStats.calories} / {userData.profile.preferences.dailyCalorieGoal} kcal
                </span>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={macroChartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="var(--deity-accent)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="maha-card p-5">
              <h3 className="font-display text-base font-semibold mb-3">Logged Meals Today</h3>
              {todayStats.logs.length === 0 ? (
                <p className="text-sm text-[var(--maha-text-muted)]">No meals logged today yet.</p>
              ) : (
                <ul className="divide-y divide-[var(--maha-border)]">
                  {todayStats.logs.map((item) => (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {item.photoDataUrl && (
                          <img
                            src={item.photoDataUrl}
                            alt={item.foodName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.foodName}</p>
                          <p className="text-xs text-[var(--maha-text-muted)] font-mono-num">
                            {item.mealType} · ~{item.calories} kcal · P {item.protein}g · C {item.carbs}g · F {item.fat}g
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${item.foodName}`}
                        onClick={() => deleteFoodLog(item.id)}
                        className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: IS THIS FOOD SUITABLE FOR ME? */}
      {tab === 'checker' && (
        <section className="max-w-2xl maha-card p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold">&ldquo;Is this food suitable for me?&rdquo;</h2>
            <p className="text-xs text-[var(--maha-text-muted)] mt-1">
              Checks against your saved diet ({userData.profile.dietaryPreference}), allergies (
              {userData.profile.allergies.join(', ') || 'None'}), and noted wellness areas.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!checkQuery.trim()) return;
              setCheckResult(evaluateFoodSuitability(checkQuery, userData.profile));
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={checkQuery}
              onChange={(e) => setCheckQuery(e.target.value)}
              placeholder="e.g. Peanut Chutney, Gulab Jamun, Ragi Idli..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-white text-sm font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              Check
            </button>
          </form>

          {checkResult && (
            <div className="p-4 rounded-xl bg-[var(--maha-surface-alt)] space-y-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                {checkResult.verdict === 'avoid-allergen' ? (
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-[var(--deity-accent)] shrink-0" />
                )}
                <span>{checkResult.headline}</span>
              </div>
              <ul className="list-disc pl-5 text-sm space-y-1">
                {checkResult.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
              <p className="text-xs text-[var(--maha-text-muted)] pt-2 border-t border-[var(--maha-border)]">
                {checkResult.disclaimer}
              </p>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: INDIAN RECIPE LIBRARY */}
      {tab === 'recipes' && (
        <div className="space-y-5">
          <div className="maha-card overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <img
              src={HEALTHY_MEAL_URL}
              alt="Wholesome homemade South Indian meal"
              referrerPolicy="no-referrer"
              className="md:col-span-4 w-full h-48 md:h-full object-cover"
            />
            <div className="md:col-span-8 p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--deity-accent)]">Home-Cooked Indian Wellness</p>
                <h2 className="font-display text-2xl font-semibold mt-1">Nourishing Everyday Recipes</h2>
                <p className="text-sm text-[var(--maha-text-muted)] mt-1">
                  Tap &ldquo;Add Ingredients to Shopping&rdquo; on any recipe to send missing groceries straight to your Shopping List.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['All', 'Veg', 'Non-Veg'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietFilter(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      dietFilter === d
                        ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                        : 'border-[var(--maha-border)] text-[var(--maha-text-muted)]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
                {(['All', 'Breakfast', 'Lunch', 'Dinner'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMealFilter(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      mealFilter === m
                        ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                        : 'border-[var(--maha-border)] text-[var(--maha-text-muted)]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredRecipes.map((rec) => (
              <article key={rec.id} className="maha-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold">{rec.title}</h3>
                      {rec.teluguTitle && (
                        <p className="text-xs text-[var(--deity-accent)] font-medium">{rec.teluguTitle}</p>
                      )}
                    </div>
                    <span className="text-xs font-mono-num text-[var(--maha-text-muted)] shrink-0">
                      {rec.prepMinutes} min
                    </span>
                  </div>

                  <p className="text-xs text-[var(--maha-text-muted)]">
                    {rec.mealType} · {rec.diet} · {rec.season} · Approx. {rec.approxCalories} kcal · {rec.approxProtein}g protein
                  </p>
                  <p className="text-xs text-[var(--maha-text)]">{rec.benefits}</p>

                  <div className="pt-2">
                    <p className="text-xs font-semibold mb-1">Ingredients:</p>
                    <p className="text-xs text-[var(--maha-text-muted)] leading-relaxed">
                      {rec.ingredients.map((i) => `${i.name} (${i.quantity})`).join(' · ')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => addRecipeToShopping(rec)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-medium text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: 'var(--deity-accent)' }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add Ingredients to Shopping</span>
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
