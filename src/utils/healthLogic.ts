import type { CalendarEvent, Medicine, UserProfile } from '../types/maha';

export function calculateAge(dateOfBirth: string, referenceDate: Date = new Date()): number | null {
  if (!dateOfBirth) return null;
  const parsed = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  let age = referenceDate.getFullYear() - parsed.getFullYear();
  const monthDiff = referenceDate.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < parsed.getDate())) {
    age--;
  }
  return age >= 0 && age < 130 ? age : null;
}

export interface MedicineAlertStatus {
  dosesPerDay: number;
  daysOfStockLeft: number;
  isLowStock: boolean; // true when <= 2 days before depletion
  isOutOfStock: boolean;
  daysUntilExpiry: number | null;
  isExpiringSoon: boolean; // within 14 days
  isExpired: boolean;
  isCourseCompleted: boolean;
}

/**
 * Computes smart medicine alerts keeping stock depletion and expiry date strictly separate.
 */
export function computeMedicineAlerts(
  medicine: Medicine,
  referenceDate: Date = new Date()
): MedicineAlertStatus {
  const dosesPerDay = Math.max(
    1,
    medicine.schedule.filter((s) => s.enabled).length
  );
  const daysOfStockLeft =
    medicine.remainingQuantity <= 0
      ? 0
      : Math.floor(medicine.remainingQuantity / dosesPerDay);

  const isOutOfStock = medicine.status === 'active' && medicine.remainingQuantity <= 0;
  const isLowStock =
    medicine.status === 'active' &&
    medicine.remainingQuantity > 0 &&
    daysOfStockLeft <= 2;

  let daysUntilExpiry: number | null = null;
  let isExpired = false;
  let isExpiringSoon = false;

  if (medicine.expiryDate) {
    const expiry = new Date(`${medicine.expiryDate}T23:59:59`);
    if (!Number.isNaN(expiry.getTime())) {
      const diffMs = expiry.getTime() - referenceDate.getTime();
      daysUntilExpiry = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      isExpired = daysUntilExpiry < 0;
      isExpiringSoon = !isExpired && daysUntilExpiry <= 14;
    }
  }

  let isCourseCompleted = medicine.status === 'completed';
  if (!isCourseCompleted && medicine.endDate) {
    const end = new Date(`${medicine.endDate}T23:59:59`);
    if (!Number.isNaN(end.getTime()) && referenceDate.getTime() > end.getTime()) {
      isCourseCompleted = true;
    }
  }

  return {
    dosesPerDay,
    daysOfStockLeft,
    isLowStock,
    isOutOfStock,
    daysUntilExpiry,
    isExpiringSoon,
    isExpired,
    isCourseCompleted,
  };
}

export interface WellnessTopic {
  title: string;
  focus: string;
  guidance: string;
  screeningNote: string;
}

/**
 * Educational age-based wellness guide. Never diagnoses or assumes deficiencies from age alone.
 */
export function getAgeWellnessGuide(age: number | null): {
  bracketLabel: string;
  disclaimer: string;
  topics: WellnessTopic[];
} {
  const safeAge = age ?? 38;
  const disclaimer =
    'Educational wellness guidance only — never a medical diagnosis. Discuss individual nutrient tests or screenings with your doctor rather than assuming any deficiency from age alone.';

  if (safeAge < 35) {
    return {
      bracketLabel: 'Ages 18–34 · Foundation & Energy',
      disclaimer,
      topics: [
        {
          title: 'Bone & Iron Awareness',
          focus: 'Daily nourishment',
          guidance: 'Include calcium-rich foods (ragi, curd, sesame) and iron-rich greens paired with vitamin C.',
          screeningNote: 'Ask your physician whether routine CBC or Vitamin D checks make sense for your energy levels.',
        },
        {
          title: 'Sleep & Stress Rhythm',
          focus: 'Restorative recovery',
          guidance: 'Aim for 7–8 hours of regular sleep and brief evening screen-free wind-down.',
          screeningNote: 'Track persistent fatigue with your doctor rather than self-supplementing.',
        },
        {
          title: 'Preventive Movement',
          focus: 'Posture & stamina',
          guidance: 'Combine 30 minutes of brisk walking with gentle core and back-strengthening stretches.',
          screeningNote: 'Annual blood pressure and dental check-ups build lifelong health baselines.',
        },
      ],
    };
  }

  if (safeAge < 50) {
    return {
      bracketLabel: 'Ages 35–49 · Vitality, Heart & Bone Care',
      disclaimer,
      topics: [
        {
          title: 'Muscle & Bone Maintenance',
          focus: 'Strength & calcium',
          guidance: 'Add 2 days of light resistance or bodyweight strength exercises alongside daily walking and adequate protein at every meal.',
          screeningNote: 'Discuss Vitamin D, Vitamin B12, and thyroid panels with your doctor during annual check-ups.',
        },
        {
          title: 'Heart & Metabolic Balance',
          focus: 'Steady energy',
          guidance: 'Balance Indian meals with extra sabzi/fibre, moderate oil, and short 10-minute post-meal walks.',
          screeningNote: 'Periodic fasting blood sugar, HbA1c, and lipid profile screenings are commonly discussed in this decade.',
        },
        {
          title: 'Eye Health & Restful Sleep',
          focus: 'Screen & evening care',
          guidance: 'Follow the 20-20-20 rule for eye rest and keep dinners light 2 hours before bedtime.',
          screeningNote: 'Schedule routine eye examinations every 1–2 years.',
        },
      ],
    };
  }

  return {
    bracketLabel: 'Ages 50+ · Graceful Strength, Balance & Heart Health',
    disclaimer,
    topics: [
      {
        title: 'Joint, Bone & Balance Care',
        focus: 'Mobility & stability',
        guidance: 'Practice gentle daily balance poses, chair or wall stretches, and protein-rich home meals to protect muscle mass.',
        screeningNote: 'Talk with your doctor about bone density (DEXA), Vitamin D, and B12 testing.',
      },
      {
        title: 'Cardiovascular & Blood Pressure Care',
        focus: 'Daily calm',
        guidance: 'Favor potassium-rich vegetables, moderate salt, warm hydration, and relaxed morning walks.',
        screeningNote: 'Keep regular blood pressure, lipid, kidney, and HbA1c follow-ups as advised by your physician.',
      },
      {
        title: 'Vision, Hearing & Restorative Sleep',
        focus: 'Sensory wellness',
        guidance: 'Enjoy morning sunlight gently for circadian rhythm and soothing pranayama before sleep.',
        screeningNote: 'Annual eye check-ups help preserve crisp, comfortable vision.',
      },
    ],
  };
}

export interface FoodSuitabilityResult {
  verdict: 'generally-fits' | 'use-caution' | 'avoid-allergen';
  headline: string;
  reasons: string[];
  disclaimer: string;
}

/**
 * Educational suitability checker based on profile allergies, diet preferences, and health conditions.
 * Never guarantees medical safety.
 */
export function evaluateFoodSuitability(
  foodText: string,
  profile: UserProfile
): FoodSuitabilityResult {
  const normalized = foodText.toLowerCase();
  const reasons: string[] = [];
  let verdict: FoodSuitabilityResult['verdict'] = 'generally-fits';

  for (const allergy of profile.allergies) {
    const clean = allergy.trim().toLowerCase();
    const singular = clean.length > 4 && clean.endsWith('s') ? clean.slice(0, -1) : clean;
    if (clean && (normalized.includes(clean) || (singular && normalized.includes(singular)))) {
      verdict = 'avoid-allergen';
      reasons.push(`Contains or mentions "${allergy}", which is listed in your saved allergies.`);
    }
  }

  const nonVegKeywords = ['chicken', 'mutton', 'fish', 'prawn', 'meat', 'beef', 'pork', 'egg'];
  if (
    (profile.dietaryPreference === 'vegetarian' ||
      profile.dietaryPreference === 'vegan' ||
      profile.dietaryPreference === 'satvik') &&
    nonVegKeywords.some((kw) => normalized.includes(kw))
  ) {
    if (verdict === 'generally-fits') verdict = 'use-caution';
    reasons.push(`May conflict with your ${profile.dietaryPreference} dietary preference.`);
  }

  if (profile.dietaryPreference === 'vegan') {
    const dairyKeywords = ['paneer', 'ghee', 'milk', 'curd', 'yogurt', 'butter', 'cheese', 'cream'];
    if (dairyKeywords.some((kw) => normalized.includes(kw))) {
      if (verdict === 'generally-fits') verdict = 'use-caution';
      reasons.push('Includes dairy ingredients which differ from a vegan preference.');
    }
  }

  const conditionsLower = profile.healthConditions.map((c) => c.toLowerCase());
  const isSugarWatch = conditionsLower.some((c) => c.includes('diab') || c.includes('sugar'));
  const isBpWatch = conditionsLower.some((c) => c.includes('bp') || c.includes('pressure') || c.includes('hypertension'));

  if (isSugarWatch && ['gulab jamun', 'jalebi', 'sweet', 'sugar', 'halwa', 'payasam', 'ladoo', 'cake'].some((k) => normalized.includes(k))) {
    if (verdict === 'generally-fits') verdict = 'use-caution';
    reasons.push('Higher-sugar items are best enjoyed in mindful portions when monitoring blood sugar.');
  }

  if (isBpWatch && ['pickle', 'avakaya', 'papad', 'chips', 'fried', 'salty'].some((k) => normalized.includes(k))) {
    if (verdict === 'generally-fits') verdict = 'use-caution';
    reasons.push('Traditional pickles/salty snacks can be high in sodium; consider a light portion.');
  }

  if (reasons.length === 0) {
    reasons.push(
      `No conflicts detected against your saved ${profile.dietaryPreference} preferences or allergy list.`
    );
  }

  const headline =
    verdict === 'avoid-allergen'
      ? 'Allergy Alert — Please Avoid or Verify Ingredients'
      : verdict === 'use-caution'
      ? 'Enjoy Mindfully — Check Portions & Ingredients'
      : 'Generally Aligns With Your Saved Preferences';

  return {
    verdict,
    headline,
    reasons,
    disclaimer:
      'Informational guidance only — MAHA cannot guarantee medical safety or hidden restaurant/packaged allergens. Always verify labels and follow your doctor or dietitian.',
  };
}

export function buildICSContent(event: CalendarEvent): string {
  const cleanDate = event.date.replace(/-/g, '');
  const timePart = event.time ? event.time.replace(':', '') + '00' : '090000';
  const dtStart = `${cleanDate}T${timePart}`;
  const summary = event.title.replace(/[,;\n]/g, ' ');
  const description = (event.notes || `${event.category} — Scheduled in MAHA`).replace(/[,;\n]/g, ' ');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MAHA Life Companion//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@maha.app`,
    `DTSTART:${dtStart}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildGoogleCalendarUrl(event: CalendarEvent): string {
  const cleanDate = event.date.replace(/-/g, '');
  const startTime = event.time ? event.time.replace(':', '') + '00' : '090000';
  const endHour = event.time
    ? String(Math.min(23, Number(event.time.split(':')[0]) + 1)).padStart(2, '0')
    : '10';
  const endMin = event.time ? event.time.split(':')[1] || '00' : '00';
  const endTime = `${endHour}${endMin}00`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${cleanDate}T${startTime}/${cleanDate}T${endTime}`,
    details: event.notes || `${event.category} scheduled in MAHA`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function getTodayISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
