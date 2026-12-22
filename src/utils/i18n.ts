import type { AppLanguage, ModuleId } from '../types/maha';

export interface UIStrings {
  appTagline: string;
  nav: Record<ModuleId, string>;
  common: {
    searchPlaceholder: string;
    quickAdd: string;
    notifications: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    markTaken: string;
    taken: string;
    completed: string;
    pending: string;
    signOut: string;
    connectApiKey: string;
    noResults: string;
    shaktiPoints: string;
  };
  home: {
    morningGreeting: string;
    afternoonGreeting: string;
    eveningGreeting: string;
    dailyBriefing: string;
    waterTracker: string;
    medicinesToday: string;
    upcomingAppointments: string;
    pendingTasks: string;
    celebrations: string;
    mealsSummary: string;
    walkingProgress: string;
    devotionalPlans: string;
    dailyReflection: string;
    upcomingBills: string;
    customizeDashboard: string;
  };
}

const EN_STRINGS: UIStrings = {
  appTagline: 'Making Every Day Easier, Healthier & Happier.',
  nav: {
    home: 'My Home',
    themes: 'Themes',
    ai: 'MAHA AI',
    health: 'My Health',
    food: 'Food & Nutrition',
    fitness: 'Fitness & Yoga',
    calendar: 'My Calendar',
    tasks: 'My Tasks',
    shopping: 'Shopping',
    money: 'My Money',
    devotional: 'Devotional Space',
    watch: 'Watch & Learn',
    family: 'Family Connect',
    diary: 'My Diary',
    documents: 'My Documents',
    settings: 'Settings',
  },
  common: {
    searchPlaceholder: 'Search tasks, medicines, recipes, notes...',
    quickAdd: 'Quick Add',
    notifications: 'Notifications',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    markTaken: 'Mark Taken',
    taken: 'Taken',
    completed: 'Completed',
    pending: 'Pending',
    signOut: 'Sign Out',
    connectApiKey: 'Connect Gemini API Key',
    noResults: 'No matching records found.',
    shaktiPoints: 'Shakti Points',
  },
  home: {
    morningGreeting: 'Subhodayam',
    afternoonGreeting: 'Good afternoon',
    eveningGreeting: 'Subha Sandhya',
    dailyBriefing: 'Daily Briefing',
    waterTracker: 'Water Intake',
    medicinesToday: "Today's Medicines",
    upcomingAppointments: 'Upcoming Appointments',
    pendingTasks: 'Pending Tasks',
    celebrations: 'Birthdays & Festivals',
    mealsSummary: "Today's Meals",
    walkingProgress: 'Walking Progress',
    devotionalPlans: 'Devotional Plans',
    dailyReflection: 'Daily Grace',
    upcomingBills: 'Home Bills',
    customizeDashboard: 'Customize Widgets',
  },
};

const TE_STRINGS: UIStrings = {
  appTagline: 'ప్రతి రోజును మరింత సులభంగా, ఆరోగ్యంగా మరియు ఆనందంగా మార్చే నేస్తం.',
  nav: {
    home: 'నా హోమ్',
    themes: 'థీమ్స్',
    ai: 'మహా AI',
    health: 'నా ఆరోగ్యం',
    food: 'ఆహారం & పోషణ',
    fitness: 'ఫిట్‌నెస్ & యోగా',
    calendar: 'నా క్యాలెండర్',
    tasks: 'నా పనులు',
    shopping: 'షాపింగ్',
    money: 'నా డబ్బు',
    devotional: 'భక్తి స్థలం',
    watch: 'చూడండి & నేర్చుకోండి',
    family: 'కుటుంబం',
    diary: 'నా డైరీ',
    documents: 'నా డాక్యుమెంట్లు',
    settings: 'సెట్టింగ్స్',
  },
  common: {
    searchPlaceholder: 'పనులు, మందులు, వంటకాలు వెతకండి...',
    quickAdd: 'త్వరగా జోడించండి',
    notifications: 'నోటిఫికేషన్లు',
    save: 'సేవ్ చేయండి',
    cancel: 'రద్దు చేయండి',
    delete: 'తొలగించండి',
    edit: 'మార్చండి',
    add: 'జోడించండి',
    markTaken: 'వేసుకున్నాను',
    taken: 'వేసుకున్నారు',
    completed: 'పూర్తయింది',
    pending: 'మిగిలి ఉన్నాయి',
    signOut: 'సైన్ అవుట్',
    connectApiKey: 'Gemini API కీ కనెక్ట్ చేయండి',
    noResults: 'ఫలితాలు ఏవీ కనుగొనబడలేదు.',
    shaktiPoints: 'శక్తి పాయింట్లు',
  },
  home: {
    morningGreeting: 'శుభోదయం',
    afternoonGreeting: 'శుభ మధ్యాహ్నం',
    eveningGreeting: 'శుభ సంధ్య',
    dailyBriefing: 'ఈ రోజు సారాంశం',
    waterTracker: 'నీటి వినియోగం',
    medicinesToday: 'ఈ రోజు మందులు',
    upcomingAppointments: 'డాక్టర్ అపాయింట్‌మెంట్లు',
    pendingTasks: 'మిగిలిన పనులు',
    celebrations: 'పుట్టినరోజులు & పండుగలు',
    mealsSummary: 'ఈ రోజు ఆహారం',
    walkingProgress: 'నడక పురోగతి',
    devotionalPlans: 'భక్తి ప్రణాళికలు',
    dailyReflection: 'నేటి శుభ వాక్యం',
    upcomingBills: 'ఇంటి బిల్లులు',
    customizeDashboard: 'విడ్జెట్లు మార్చండి',
  },
};

export function getUIStrings(lang: AppLanguage): UIStrings {
  return lang === 'te' ? TE_STRINGS : EN_STRINGS;
}
