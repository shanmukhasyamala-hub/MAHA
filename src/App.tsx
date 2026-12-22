import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MahaProvider, useMaha } from './context/MahaContext';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingWizard } from './components/OnboardingWizard';
import { AppShell } from './components/AppShell';
import { MyHomeModule } from './modules/MyHomeModule';
import { ThemesModule } from './modules/ThemesModule';
import { MahaAIModule } from './modules/MahaAIModule';
import { MyHealthModule } from './modules/MyHealthModule';
import { FoodNutritionModule } from './modules/FoodNutritionModule';
import { FitnessYogaModule } from './modules/FitnessYogaModule';
import { CalendarModule } from './modules/CalendarModule';
import { TasksHomeModule } from './modules/TasksHomeModule';
import { ShoppingModule } from './modules/ShoppingModule';
import { MoneyModule } from './modules/MoneyModule';
import { DevotionalModule } from './modules/DevotionalModule';
import { WatchLearnModule } from './modules/WatchLearnModule';
import { FamilyConnectModule } from './modules/FamilyConnectModule';
import { DiaryModule } from './modules/DiaryModule';
import { DocumentsModule } from './modules/DocumentsModule';
import { SettingsModule } from './modules/SettingsModule';
import { CongratsReplyPage } from './components/CongratsReplyPage';

const MahaAppContent: React.FC = () => {
  const { isAuthenticated, userData, activeModule } = useMaha();

  if (!isAuthenticated || !userData) {
    return <AuthScreen />;
  }

  if (!userData.profile.onboardingComplete) {
    return <OnboardingWizard />;
  }

  const reducedMotion = userData.profile.preferences.reducedMotion;

  const renderModule = () => {
    switch (activeModule) {
      case 'home':
        return <MyHomeModule />;
      case 'themes':
        return <ThemesModule />;
      case 'ai':
        return <MahaAIModule />;
      case 'health':
        return <MyHealthModule />;
      case 'food':
        return <FoodNutritionModule />;
      case 'fitness':
        return <FitnessYogaModule />;
      case 'calendar':
        return <CalendarModule />;
      case 'tasks':
        return <TasksHomeModule />;
      case 'shopping':
        return <ShoppingModule />;
      case 'money':
        return <MoneyModule />;
      case 'devotional':
        return <DevotionalModule />;
      case 'watch':
        return <WatchLearnModule />;
      case 'family':
        return <FamilyConnectModule />;
      case 'diary':
        return <DiaryModule />;
      case 'documents':
        return <DocumentsModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <MyHomeModule />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeModule}
          initial={reducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderModule()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
};

export default function App() {
  const isCongratsRoute =
    typeof window !== 'undefined' &&
    /^\/congrats\/?$/i.test(window.location.pathname);

  if (isCongratsRoute) {
    return <CongratsReplyPage />;
  }

  return (
    <MahaProvider>
      <MahaAppContent />
    </MahaProvider>
  );
}
