import type { NotificationCategory, NotificationLanguage } from '../types/maha';
import type { DeityTheme } from './deityThemes';

export interface NotificationFormatOptions {
  language: NotificationLanguage;
  name: string;
  prefixAmma: boolean;
  category: NotificationCategory;
  params?: Record<string, string | number>;
}

/**
 * Resolves the user's dynamic display name strictly from saved Nickname first,
 * then Full Name, falling back to 'Amma' (never hardcoded to a specific person).
 */
export function getProfileDisplayName(
  profile?: { nickname?: string; name?: string; fullName?: string } | null
): string {
  return (
    profile?.nickname?.trim() ||
    profile?.fullName?.trim() ||
    profile?.name?.trim() ||
    'Amma'
  );
}

/**
 * Formats the display addressee cleanly using the user's dynamic display name
 * and optional "Amma" honorific. Completely independent of App UI language.
 */
export function buildAddressee(name: string, prefixAmma: boolean, language: NotificationLanguage): string {
  const cleanName = (name || 'Amma').trim();
  if (!prefixAmma) return cleanName;
  if (language === 'te') {
    return cleanName.includes('అమ్మ') ? cleanName : `${cleanName} అమ్మ`;
  }
  return cleanName.toLowerCase().includes('amma') ? cleanName : `${cleanName} Amma`;
}

/**
 * Returns the day-themed deity notification heading matching the active weekly deity theme.
 */
export function formatDayThemedNotificationTitle(theme: DeityTheme): string {
  return theme.notificationTitle;
}

/**
 * Generates personalized notification text strictly in the user's ISOLATED Notification Language
 * ('en' | 'te' | 'te-rom'), without ever affecting the main App UI language.
 */
export function formatPersonalizedNotification(options: NotificationFormatOptions): string {
  const { language, name, prefixAmma, category, params = {} } = options;
  const who = buildAddressee(name, prefixAmma, language);

  const med = String(params.medicineName || 'B12');
  const timing = String(params.timing || 'lunch');
  const doctor = String(params.doctorName || 'Doctor');
  const time = String(params.time || '10:00 AM');
  const daysLeft = Number(params.daysLeft ?? 2);
  const targetGlasses = Number(params.targetGlasses ?? 8);
  const taskTitle = String(params.taskTitle || 'your task');
  const billTitle = String(params.billTitle || 'household bill');
  const amount = String(params.amount || '');
  const poojaName = String(params.poojaName || 'sandhya deepam');
  const personName = String(params.personName || 'your family member');
  const festivalName = String(params.festivalName || 'upcoming festival');

  if (language === 'te') {
    switch (category) {
      case 'water':
        return `${who}, నీళ్లు తాగు! (లక్ష్యం: రోజుకు ${targetGlasses} గ్లాసులు)`;
      case 'medicine':
        return `${who}, ${med} టాబ్లెట్ వేసుకోవడానికి సమయం అయ్యింది (${timing}).`;
      case 'medicine_low_stock':
        return `${who}, ${med} మందులు ఇంకా ${daysLeft} రోజులకు మాత్రమే ఉన్నాయి. రీఫిల్ చేయండి.`;
      case 'medicine_expiry':
        return `${who}, ${med} మందు గడువు త్వరలో ముగుస్తుంది. దయచేసి తేదీని పరిశీలించండి.`;
      case 'appointment':
        return `${who}, డాక్టర్ ${doctor} గారి అపాయింట్‌మెంట్ ${time} కి ఉంది.`;
      case 'devotional':
        return `${who}, ${poojaName} పూజ / దీపారాధన సమయం అయ్యింది.`;
      case 'bill':
        return `${who}, ${billTitle} బిల్లు ${amount ? `₹${amount} ` : ''}చెల్లించాల్సిన గడువు దగ్గరలో ఉంది.`;
      case 'task':
        return `${who}, ఈ రోజు చేయాల్సిన పని గుర్తు: ${taskTitle}.`;
      case 'walking':
        return `${who}, కొద్దిసేపు నడకకు (వాకింగ్) వెళ్ళడానికి మంచి సమయం!`;
      case 'yoga':
        return `${who}, ప్రశాంతమైన యోగా మరియు ప్రాణాయామం చేసే సమయం అయ్యింది.`;
      case 'birthday':
        return `${who}, ఈ రోజు ${personName} గారి పుట్టినరోజు శుభాకాంక్షలు చెప్పండి!`;
      case 'festival':
        return `${who}, ${festivalName} పండుగ శుభాకాంక్షలు! పూజ ఏర్పాట్లు చూసుకోండి.`;
    }
  }

  if (language === 'te-rom') {
    switch (category) {
      case 'water':
        return `${who}, water thagu! (Target: ${targetGlasses} glasses today)`;
      case 'medicine':
        return `${who}, ${timing} taruvatha ${med} tablet vesukondi.`;
      case 'medicine_low_stock':
        return `${who}, ${med} tablets inka ${daysLeft} days ki matrame unnayi. Refill chesukondi.`;
      case 'medicine_expiry':
        return `${who}, ${med} expiry date deggara padindi. Okasari check cheyandi.`;
      case 'appointment':
        return `${who}, Dr. ${doctor} appointment ${time} ki undi, marchipokandi.`;
      case 'devotional':
        return `${who}, ${poojaName} pette samayam ayyindi.`;
      case 'bill':
        return `${who}, ${billTitle} bill ${amount ? `(₹${amount}) ` : ''}due date deggara undi.`;
      case 'task':
        return `${who}, e roju pending task reminder: ${taskTitle}.`;
      case 'walking':
        return `${who}, konchem sepu walking ki veldam randi!`;
      case 'yoga':
        return `${who}, yoga mariyu breathing practice chese time ayyindi.`;
      case 'birthday':
        return `${who}, e roju ${personName} birthday! Wish cheyandi.`;
      case 'festival':
        return `${who}, ${festivalName} festival vachindi — pooja checklist okasari chudandi.`;
    }
  }

  // Default: English ('en')
  switch (category) {
    case 'water':
      return `${who}, please drink a glass of water! (Target: ${targetGlasses} glasses today)`;
    case 'medicine':
      return `${who}, it is time to take ${med} (${timing}).`;
    case 'medicine_low_stock':
      return `${who}, ${med} is running low (${daysLeft} days left based on your schedule).`;
    case 'medicine_expiry':
      return `${who}, ${med} is approaching its expiry date. Please check the pack.`;
    case 'appointment':
      return `${who}, reminder for Dr. ${doctor} appointment at ${time}.`;
    case 'devotional':
      return `${who}, it is time for ${poojaName} and evening prayers.`;
    case 'bill':
      return `${who}, ${billTitle} bill ${amount ? `(₹${amount}) ` : ''}is due soon.`;
    case 'task':
      return `${who}, gentle reminder for your task: ${taskTitle}.`;
    case 'walking':
      return `${who}, time for a refreshing walk to reach your daily step goal!`;
    case 'yoga':
      return `${who}, take a few calm minutes for your yoga & breathing session.`;
    case 'birthday':
      return `${who}, today is ${personName}'s birthday! Send your warm wishes.`;
    case 'festival':
      return `${who}, ${festivalName} is coming up. Review your pooja preparations.`;
  }
}

export function getSpeechLocaleForNotification(language: NotificationLanguage): string {
  if (language === 'te') return 'te-IN';
  if (language === 'te-rom') return 'en-IN';
  return 'en-IN';
}
