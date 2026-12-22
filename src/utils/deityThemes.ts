import type { DayOfWeekIndex } from '../types/maha';

export type DeityMotif =
  | 'shiva'
  | 'hanuman'
  | 'vinayaka'
  | 'saibaba'
  | 'lakshmi'
  | 'venkateswara'
  | 'surya';

export interface DailyPoojaDefaultItem {
  id: string;
  label: string;
  defaultDone: boolean;
}

export interface DeityTheme {
  dayIndex: DayOfWeekIndex;
  daySlug: 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
  englishDay: string;
  teluguDay: string;
  teluguDayScript: string;
  deityName: string;
  deityShortBanner: string;
  deityTelugu: string;
  crestTitle: string;
  crestSubtitle: string;
  greeting: string;
  greetingTelugu: string;
  notificationTitle: string;
  blessingQuote: string;
  motif: DeityMotif;
  heroArtwork: string;
  avatarArtwork: string;
  poojaCardTitle: string;
  poojaCardSubtitle: string;
  defaultPoojaItems: DailyPoojaDefaultItem[];
  light: {
    navBg: string;
    heroFrom: string;
    heroTo: string;
    canvasFrom: string;
    canvasTo: string;
    activePill: string;
    activePillText: string;
    accent: string;
    accentStrong: string;
    accentSoft: string;
    secondary: string;
    secondarySoft: string;
    tintBg: string;
    bannerFrom: string;
    bannerTo: string;
    border: string;
    cardBorder: string;
    goldAccent: string;
    glowColor: string;
  };
  dark: {
    navBg: string;
    heroFrom: string;
    heroTo: string;
    canvasFrom: string;
    canvasTo: string;
    activePill: string;
    activePillText: string;
    accent: string;
    accentStrong: string;
    accentSoft: string;
    secondary: string;
    secondarySoft: string;
    tintBg: string;
    bannerFrom: string;
    bannerTo: string;
    border: string;
    cardBorder: string;
    goldAccent: string;
    glowColor: string;
  };
}

export const DEITY_THEMES: Record<DayOfWeekIndex, DeityTheme> = {
  // 0 = Sunday (Adivaram) — Lord Surya Bhagavan
  0: {
    dayIndex: 0,
    daySlug: 'sunday',
    englishDay: 'Sunday',
    teluguDay: 'Adivaram',
    teluguDayScript: 'ఆదివారం',
    deityName: 'Lord Surya Bhagavan',
    deityShortBanner: 'Sunday Theme',
    deityTelugu: 'శ్రీ సూర్య భగవాన్',
    crestTitle: 'LORD SURYA THEME',
    crestSubtitle: 'ADIVARAM / ఆదివారం',
    greeting: 'Om Suryaya Namah',
    greetingTelugu: 'ఓం సూర్యాయ నమః',
    notificationTitle: 'Adivaram • Om Suryaya Namah',
    blessingQuote: 'May the golden morning light fill your home with vitality, clarity, and warm health.',
    motif: 'surya',
    heroArtwork: '/assets/deities/sunday.png',
    avatarArtwork: '/assets/deities/sunday-avatar.png',
    poojaCardTitle: 'Sunday Surya Pooja • సూర్య నమస్కారాలు',
    poojaCardSubtitle: 'Sunday Arghyam & Pooja',
    defaultPoojaItems: [
      { id: 'sun-1', label: 'Morning Arghyam Offered (Sunrise)', defaultDone: true },
      { id: 'sun-2', label: 'Aditya Hrudayam Chanting', defaultDone: true },
      { id: 'sun-3', label: '12 Surya Namaskaram sets', defaultDone: true },
      { id: 'sun-4', label: 'Evening Sandhya Deepam (6:00 PM)', defaultDone: false },
    ],
    light: {
      navBg: '#5D2C10',
      heroFrom: '#6F3614',
      heroTo: '#944A1D',
      canvasFrom: '#944A1D',
      canvasTo: '#BA6A26',
      activePill: '#E29824',
      activePillText: '#3A1A05',
      accent: '#C76512',
      accentStrong: '#8B4108',
      accentSoft: '#FFF0D6',
      secondary: '#E64A19',
      secondarySoft: '#FDECE6',
      tintBg: '#944A1D',
      bannerFrom: '#6F3614',
      bannerTo: '#944A1D',
      border: 'rgba(217, 107, 0, 0.35)',
      cardBorder: '#4B220B',
      goldAccent: '#FFD166',
      glowColor: 'rgba(255, 193, 7, 0.45)',
    },
    dark: {
      navBg: '#361808',
      heroFrom: '#441E0B',
      heroTo: '#592910',
      canvasFrom: '#23140B',
      canvasTo: '#331D0F',
      activePill: '#E29824',
      activePillText: '#2A1204',
      accent: '#FFA726',
      accentStrong: '#FFD180',
      accentSoft: 'rgba(255, 167, 38, 0.18)',
      secondary: '#FF7043',
      secondarySoft: 'rgba(255, 112, 67, 0.15)',
      tintBg: '#23140B',
      bannerFrom: '#441E0B',
      bannerTo: '#592910',
      border: 'rgba(255, 167, 38, 0.32)',
      cardBorder: '#7A4319',
      goldAccent: '#FFD166',
      glowColor: 'rgba(255, 167, 38, 0.42)',
    },
  },
  // 1 = Monday (Somavaram) — Lord Shiva
  1: {
    dayIndex: 1,
    daySlug: 'monday',
    englishDay: 'Monday',
    teluguDay: 'Somavaram',
    teluguDayScript: 'సోమవారం',
    deityName: 'Lord Shiva',
    deityShortBanner: 'Monday Theme',
    deityTelugu: 'శ్రీ మహాశివుడు',
    crestTitle: 'LORD SHIVA THEME',
    crestSubtitle: 'SOMAVARAM / సోమవారం',
    greeting: 'Om Namah Shivaya',
    greetingTelugu: 'ఓం నమః శివాయ',
    notificationTitle: 'Somavaram Reminder • Om Namah Shivaya',
    blessingQuote: 'May stillness, calm strength, and serene balance guide every moment of your day.',
    motif: 'shiva',
    heroArtwork: '/assets/deities/monday.png',
    avatarArtwork: '/assets/deities/monday-avatar.png',
    poojaCardTitle: 'Monday Somavaram Pooja • శివ పూజ',
    poojaCardSubtitle: 'Monday Fasting / Upavasam',
    defaultPoojaItems: [
      { id: 'mon-1', label: 'Mandiram Cleaning & Deepam', defaultDone: true },
      { id: 'mon-2', label: 'Abhishekam (Milk & Water)', defaultDone: true },
      { id: 'mon-3', label: 'Bilva Leaves & Flowers Offered', defaultDone: true },
      { id: 'mon-4', label: 'Evening Shiva Temple Visit (6:00 PM)', defaultDone: false },
    ],
    light: {
      navBg: '#1A2D4D',
      heroFrom: '#1D3354',
      heroTo: '#2F4D72',
      canvasFrom: '#315075',
      canvasTo: '#476E93',
      activePill: '#4D7491',
      activePillText: '#FFFFFF',
      accent: '#2B537B',
      accentStrong: '#1A3452',
      accentSoft: '#E1EBF5',
      secondary: '#6B7E94',
      secondarySoft: '#EEF3F8',
      tintBg: '#315075',
      bannerFrom: '#1D3354',
      bannerTo: '#2F4D72',
      border: 'rgba(44, 74, 111, 0.35)',
      cardBorder: '#152540',
      goldAccent: '#E4CD92',
      glowColor: 'rgba(147, 197, 253, 0.42)',
    },
    dark: {
      navBg: '#101C30',
      heroFrom: '#14233C',
      heroTo: '#1E3352',
      canvasFrom: '#111924',
      canvasTo: '#1A283A',
      activePill: '#4D7491',
      activePillText: '#FFFFFF',
      accent: '#82B1DF',
      accentStrong: '#B4D3F2',
      accentSoft: 'rgba(130, 177, 223, 0.18)',
      secondary: '#B0C4DE',
      secondarySoft: 'rgba(176, 196, 222, 0.14)',
      tintBg: '#111924',
      bannerFrom: '#14233C',
      bannerTo: '#1E3352',
      border: 'rgba(130, 177, 223, 0.32)',
      cardBorder: '#355073',
      goldAccent: '#E4CD92',
      glowColor: 'rgba(130, 177, 223, 0.4)',
    },
  },
  // 2 = Tuesday (Mangalavaram) — Lord Hanuman
  2: {
    dayIndex: 2,
    daySlug: 'tuesday',
    englishDay: 'Tuesday',
    teluguDay: 'Mangalavaram',
    teluguDayScript: 'మంగళవారం',
    deityName: 'Lord Hanuman',
    deityShortBanner: 'Tuesday Theme',
    deityTelugu: 'శ్రీ వీరాంజనేయ స్వామి',
    crestTitle: 'LORD HANUMAN THEME',
    crestSubtitle: 'MANGALAVARAM / మంగళవారం',
    greeting: 'Jai Sri Ram • Jai Hanuman',
    greetingTelugu: 'జై శ్రీరామ్ · జై హనుమాన్',
    notificationTitle: 'Mangalavaram • Jai Hanuman',
    blessingQuote: 'May quiet courage, steady devotion, and protection surround you and your family.',
    motif: 'hanuman',
    heroArtwork: '/assets/deities/tuesday.png',
    avatarArtwork: '/assets/deities/tuesday-avatar.png',
    poojaCardTitle: 'Tuesday Hanuman Pooja • ఆంజనేయ పూజ',
    poojaCardSubtitle: 'Hanuman Chalisa Vratam',
    defaultPoojaItems: [
      { id: 'tue-1', label: 'Mandiram Cleaning & Deepam', defaultDone: true },
      { id: 'tue-2', label: 'Sindoor & Marigold Offering', defaultDone: true },
      { id: 'tue-3', label: 'Hanuman Chalisa Chanting (8:00 AM)', defaultDone: true },
      { id: 'tue-4', label: 'Evening Temple Visit & Pradakshinam (6:00 PM)', defaultDone: false },
    ],
    light: {
      navBg: '#5F2011',
      heroFrom: '#732815',
      heroTo: '#973C1D',
      canvasFrom: '#973C1D',
      canvasTo: '#C05926',
      activePill: '#D86327',
      activePillText: '#FFFFFF',
      accent: '#C94B14',
      accentStrong: '#8C2F08',
      accentSoft: '#FDECE3',
      secondary: '#FF6B35',
      secondarySoft: '#FFF2EB',
      tintBg: '#973C1D',
      bannerFrom: '#732815',
      bannerTo: '#973C1D',
      border: 'rgba(216, 74, 10, 0.35)',
      cardBorder: '#4A180B',
      goldAccent: '#F3C56B',
      glowColor: 'rgba(255, 138, 61, 0.45)',
    },
    dark: {
      navBg: '#3A130A',
      heroFrom: '#49190D',
      heroTo: '#622312',
      canvasFrom: '#21100B',
      canvasTo: '#351A10',
      activePill: '#D86327',
      activePillText: '#FFFFFF',
      accent: '#FF8552',
      accentStrong: '#FFB394',
      accentSoft: 'rgba(255, 133, 82, 0.18)',
      secondary: '#FF9E6D',
      secondarySoft: 'rgba(255, 158, 109, 0.15)',
      tintBg: '#21100B',
      bannerFrom: '#49190D',
      bannerTo: '#622312',
      border: 'rgba(255, 133, 82, 0.32)',
      cardBorder: '#7D3418',
      goldAccent: '#F3C56B',
      glowColor: 'rgba(255, 133, 82, 0.42)',
    },
  },
  // 3 = Wednesday (Budhavaram) — Lord Vinayaka
  3: {
    dayIndex: 3,
    daySlug: 'wednesday',
    englishDay: 'Wednesday',
    teluguDay: 'Budhavaram',
    teluguDayScript: 'బుధవారం',
    deityName: 'Lord Vinayaka',
    deityShortBanner: 'Wednesday Theme',
    deityTelugu: 'శ్రీ వరసిద్ధి వినాయక',
    crestTitle: 'LORD VINAYAKA THEME',
    crestSubtitle: 'BUDHAVARAM / బుధవారం',
    greeting: 'Om Gam Ganapataye Namah',
    greetingTelugu: 'ఓం గం గణపతయే నమః',
    notificationTitle: 'Budhavaram • Om Gam Ganapataye',
    blessingQuote: 'May every obstacle dissolve gently and wisdom illuminate your plans today.',
    motif: 'vinayaka',
    heroArtwork: '/assets/deities/wednesday.png',
    avatarArtwork: '/assets/deities/wednesday-avatar.png',
    poojaCardTitle: 'Wednesday Vinayaka Pooja • వినాయక పూజ',
    poojaCardSubtitle: 'Budhavara Pooja',
    defaultPoojaItems: [
      { id: 'wed-1', label: 'Mandiram Cleaning & Deepam', defaultDone: true },
      { id: 'wed-2', label: 'Durva Grass & Flower Offering', defaultDone: true },
      { id: 'wed-3', label: 'Ganesha Ashtothram Chanting (7:30 AM)', defaultDone: true },
      { id: 'wed-4', label: 'Evening Prasad Distribution (Modak) (5:30 PM)', defaultDone: false },
    ],
    light: {
      navBg: '#1E4324',
      heroFrom: '#244A26',
      heroTo: '#3D5D2A',
      canvasFrom: '#3F5E2B',
      canvasTo: '#746E30',
      activePill: '#D8A832',
      activePillText: '#23300E',
      accent: '#236629',
      accentStrong: '#15441A',
      accentSoft: '#E6F4E7',
      secondary: '#D69200',
      secondarySoft: '#FFF6DB',
      tintBg: '#3F5E2B',
      bannerFrom: '#244A26',
      bannerTo: '#3D5D2A',
      border: 'rgba(56, 142, 60, 0.35)',
      cardBorder: '#143018',
      goldAccent: '#F2C75C',
      glowColor: 'rgba(242, 199, 92, 0.42)',
    },
    dark: {
      navBg: '#112815',
      heroFrom: '#16321A',
      heroTo: '#24421E',
      canvasFrom: '#121D13',
      canvasTo: '#1E2C1B',
      activePill: '#D8A832',
      activePillText: '#1A2408',
      accent: '#74C778',
      accentStrong: '#A7E2AA',
      accentSoft: 'rgba(116, 199, 120, 0.18)',
      secondary: '#FFCA4B',
      secondarySoft: 'rgba(255, 202, 75, 0.15)',
      tintBg: '#121D13',
      bannerFrom: '#16321A',
      bannerTo: '#24421E',
      border: 'rgba(116, 199, 120, 0.32)',
      cardBorder: '#325C36',
      goldAccent: '#F2C75C',
      glowColor: 'rgba(116, 199, 120, 0.38)',
    },
  },
  // 4 = Thursday (Guruvaram) — Lord Sai Baba
  4: {
    dayIndex: 4,
    daySlug: 'thursday',
    englishDay: 'Thursday',
    teluguDay: 'Guruvaram',
    teluguDayScript: 'గురువారం',
    deityName: 'Lord Sai Baba',
    deityShortBanner: 'Thursday Theme',
    deityTelugu: 'శ్రీ సాయి బాబా',
    crestTitle: 'LORD SAI BABA THEME',
    crestSubtitle: 'GURUVARAM / గురువారం',
    greeting: 'Om Sai Ram',
    greetingTelugu: 'ఓం సాయి రామ్',
    notificationTitle: 'Guruvaram • Om Sai Ram',
    blessingQuote: 'Shraddha and Saburi — faith and patience bring gentle peace to every household.',
    motif: 'saibaba',
    heroArtwork: '/assets/deities/thursday.png',
    avatarArtwork: '/assets/deities/thursday-avatar.png',
    poojaCardTitle: 'Thursday Sai Baba Pooja • సాయి బాబా పూజ',
    poojaCardSubtitle: 'Thursday Sai Pooja',
    defaultPoojaItems: [
      { id: 'thu-1', label: 'Mandiram Cleaning & Deepam', defaultDone: true },
      { id: 'thu-2', label: 'Naivedyam (Kichdi / Halwa)', defaultDone: true },
      { id: 'thu-3', label: 'Sai Satcharitra Reading (Chapter 11)', defaultDone: true },
      { id: 'thu-4', label: 'Evening Sai Bhajans & Harati (6:30 PM)', defaultDone: false },
    ],
    light: {
      navBg: '#4F3013',
      heroFrom: '#5F3914',
      heroTo: '#814E1F',
      canvasFrom: '#824F20',
      canvasTo: '#AC6929',
      activePill: '#C5833B',
      activePillText: '#FFFFFF',
      accent: '#9A5B1A',
      accentStrong: '#693D10',
      accentSoft: '#FBF0DA',
      secondary: '#D48A18',
      secondarySoft: '#FDF5E6',
      tintBg: '#824F20',
      bannerFrom: '#5F3914',
      bannerTo: '#814E1F',
      border: 'rgba(154, 99, 22, 0.35)',
      cardBorder: '#3E240E',
      goldAccent: '#F3C76E',
      glowColor: 'rgba(245, 166, 35, 0.44)',
    },
    dark: {
      navBg: '#2F1B0A',
      heroFrom: '#3D240E',
      heroTo: '#523215',
      canvasFrom: '#1D140C',
      canvasTo: '#2E2012',
      activePill: '#C5833B',
      activePillText: '#FFFFFF',
      accent: '#F0B654',
      accentStrong: '#F8D494',
      accentSoft: 'rgba(240, 182, 84, 0.18)',
      secondary: '#E2A13B',
      secondarySoft: 'rgba(226, 161, 59, 0.15)',
      tintBg: '#1D140C',
      bannerFrom: '#3D240E',
      bannerTo: '#523215',
      border: 'rgba(240, 182, 84, 0.32)',
      cardBorder: '#6E461D',
      goldAccent: '#F3C76E',
      glowColor: 'rgba(240, 182, 84, 0.4)',
    },
  },
  // 5 = Friday (Shukravaram) — Goddess Lakshmi Devi
  5: {
    dayIndex: 5,
    daySlug: 'friday',
    englishDay: 'Friday',
    teluguDay: 'Shukravaram',
    teluguDayScript: 'శుక్రవారం',
    deityName: 'Goddess Lakshmi Devi',
    deityShortBanner: 'Friday Theme',
    deityTelugu: 'శ్రీ మహాలక్ష్మీ దేవి',
    crestTitle: 'LAKSHMI DEVI THEME',
    crestSubtitle: 'FRIDAY / శుక్రవారం',
    greeting: 'Sri Mahalakshmi Namostute',
    greetingTelugu: 'శ్రీ మహాలక్ష్మీ నమోస్తుతే',
    notificationTitle: 'Shukravaram • Sri Mahalakshmi',
    blessingQuote: 'May abundance, grace, and auspicious harmony blossom in your home today.',
    motif: 'lakshmi',
    heroArtwork: '/assets/deities/friday.png',
    avatarArtwork: '/assets/deities/friday-avatar.png',
    poojaCardTitle: 'Friday Pooja Checklist • లక్ష్మీ పూజ',
    poojaCardSubtitle: 'Friday Vratam',
    defaultPoojaItems: [
      { id: 'fri-1', label: 'Mandiram Cleaning & Deepam', defaultDone: true },
      { id: 'fri-2', label: 'Flowers & Prasadam preparation', defaultDone: true },
      { id: 'fri-3', label: 'Ashtothram Chanting (7:30 AM)', defaultDone: true },
      { id: 'fri-4', label: 'Sandhya Harati (6:15 PM)', defaultDone: false },
    ],
    light: {
      navBg: '#661B32',
      heroFrom: '#74253A',
      heroTo: '#943B4D',
      canvasFrom: '#943B4D',
      canvasTo: '#B65850',
      activePill: '#C4385D',
      activePillText: '#FFFFFF',
      accent: '#B42E58',
      accentStrong: '#7A1B3A',
      accentSoft: '#FCE4EC',
      secondary: '#B8911E',
      secondarySoft: '#FBF4DE',
      tintBg: '#943B4D',
      bannerFrom: '#74253A',
      bannerTo: '#943B4D',
      border: 'rgba(189, 56, 101, 0.35)',
      cardBorder: '#4A1223',
      goldAccent: '#F2C96B',
      glowColor: 'rgba(233, 30, 99, 0.42)',
    },
    dark: {
      navBg: '#3D0F1E',
      heroFrom: '#4D1426',
      heroTo: '#652034',
      canvasFrom: '#211015',
      canvasTo: '#351922',
      activePill: '#C4385D',
      activePillText: '#FFFFFF',
      accent: '#F083A8',
      accentStrong: '#F8B6CC',
      accentSoft: 'rgba(240, 131, 168, 0.18)',
      secondary: '#E5C458',
      secondarySoft: 'rgba(229, 196, 88, 0.15)',
      tintBg: '#211015',
      bannerFrom: '#4D1426',
      bannerTo: '#652034',
      border: 'rgba(240, 131, 168, 0.32)',
      cardBorder: '#7D2C45',
      goldAccent: '#F2C96B',
      glowColor: 'rgba(240, 131, 168, 0.4)',
    },
  },
  // 6 = Saturday (Shanivaram) — Lord Venkateswara Swamy
  6: {
    dayIndex: 6,
    daySlug: 'saturday',
    englishDay: 'Saturday',
    teluguDay: 'Shanivaram',
    teluguDayScript: 'శనివారం',
    deityName: 'Lord Venkateswara Swamy',
    deityShortBanner: 'Saturday Theme',
    deityTelugu: 'శ్రీ వేంకటేశ్వర స్వామి',
    crestTitle: 'LORD VENKATESWARA THEME',
    crestSubtitle: 'SHANIVARAM / శనివారం',
    greeting: 'Govinda Govinda',
    greetingTelugu: 'గోవిందా గోవిందా',
    notificationTitle: 'Shanivaram • Govinda Govinda',
    blessingQuote: 'May Sri Srinivasa bless your family with devotion, resilience, and enduring serenity.',
    motif: 'venkateswara',
    heroArtwork: '/assets/deities/saturday.png',
    avatarArtwork: '/assets/deities/saturday-avatar.png',
    poojaCardTitle: 'Saturday Venkateswara Pooja • వెంకటేశ్వర స్వామి పూజ',
    poojaCardSubtitle: 'Saturday Special Pooja',
    defaultPoojaItems: [
      { id: 'sat-1', label: 'Mandiram Cleaning & Deepam', defaultDone: true },
      { id: 'sat-2', label: 'Tulsi Garlands Offering', defaultDone: true },
      { id: 'sat-3', label: 'Venkateswara Suprabhatam Chanting', defaultDone: true },
      { id: 'sat-4', label: 'Evening Temple Visit & Darshanam (5:30 PM)', defaultDone: false },
    ],
    light: {
      navBg: '#38154D',
      heroFrom: '#431B57',
      heroTo: '#5A2771',
      canvasFrom: '#58266E',
      canvasTo: '#6E327C',
      activePill: '#7B4696',
      activePillText: '#FFFFFF',
      accent: '#612582',
      accentStrong: '#3F1457',
      accentSoft: '#EFE6F8',
      secondary: '#2E7D32',
      secondarySoft: '#E8F3E9',
      tintBg: '#58266E',
      bannerFrom: '#431B57',
      bannerTo: '#5A2771',
      border: 'rgba(91, 42, 134, 0.35)',
      cardBorder: '#280D38',
      goldAccent: '#F0C764',
      glowColor: 'rgba(212, 175, 55, 0.42)',
    },
    dark: {
      navBg: '#220C30',
      heroFrom: '#2C113D',
      heroTo: '#3E1A52',
      canvasFrom: '#170E20',
      canvasTo: '#271734',
      activePill: '#7B4696',
      activePillText: '#FFFFFF',
      accent: '#C193EB',
      accentStrong: '#DEC1F7',
      accentSoft: 'rgba(193, 147, 235, 0.18)',
      secondary: '#D4AF37',
      secondarySoft: 'rgba(212, 175, 55, 0.15)',
      tintBg: '#170E20',
      bannerFrom: '#2C113D',
      bannerTo: '#3E1A52',
      border: 'rgba(193, 147, 235, 0.32)',
      cardBorder: '#582D78',
      goldAccent: '#F0C764',
      glowColor: 'rgba(193, 147, 235, 0.4)',
    },
  },
};

export const DEITY_WEEK_ORDER: DayOfWeekIndex[] = [1, 2, 3, 4, 5, 6, 0];

export function resolveActiveDeityTheme(
  autoSwitch: boolean,
  manualDay: DayOfWeekIndex,
  now: Date = new Date()
): DeityTheme {
  const dayIndex = (autoSwitch ? now.getDay() : manualDay) as DayOfWeekIndex;
  return DEITY_THEMES[dayIndex] ?? DEITY_THEMES[5];
}

export function applyThemeToDocument(theme: DeityTheme, darkMode: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const palette = darkMode ? theme.dark : theme.light;
  root.classList.toggle('dark', darkMode);
  root.style.setProperty('--deity-nav-bg', palette.navBg);
  root.style.setProperty('--deity-hero-from', palette.heroFrom);
  root.style.setProperty('--deity-hero-to', palette.heroTo);
  root.style.setProperty('--deity-canvas-from', palette.canvasFrom);
  root.style.setProperty('--deity-canvas-to', palette.canvasTo);
  root.style.setProperty('--deity-active-pill', palette.activePill);
  root.style.setProperty('--deity-active-pill-text', palette.activePillText);
  root.style.setProperty('--deity-accent', palette.accent);
  root.style.setProperty('--deity-accent-strong', palette.accentStrong);
  root.style.setProperty('--deity-accent-soft', palette.accentSoft);
  root.style.setProperty('--deity-secondary', palette.secondary);
  root.style.setProperty('--deity-secondary-soft', palette.secondarySoft);
  root.style.setProperty('--deity-tint-bg', palette.tintBg);
  root.style.setProperty('--deity-banner-from', palette.bannerFrom);
  root.style.setProperty('--deity-banner-to', palette.bannerTo);
  root.style.setProperty('--deity-border', palette.border);
  root.style.setProperty('--deity-card-border', palette.cardBorder);
  root.style.setProperty('--deity-gold', palette.goldAccent);
  root.style.setProperty('--deity-glow', palette.glowColor);
  root.style.setProperty('--maha-bg', darkMode ? '#1F1B1A' : '#FFFBF2');
}
