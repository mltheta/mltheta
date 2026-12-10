'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DICT, type DictKey, type Lang } from '@/lib/i18n';

export type ViewMode = 'guest' | 'signed-in';
export type ThemeMode = 'light' | 'dark';

export interface StudyPlan {
  id: string;
  name: string;
  conceptIds: string[];
}

interface AppStateContextType {
  lang: Lang;
  toggleLang: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  t: (key: DictKey) => string;
  viewMode: ViewMode;
  isSignedIn: boolean;
  toggleViewMode: () => void;
  plans: StudyPlan[];
  activePlan: StudyPlan;
  activePlanId: string;
  createPlan: (name: string, conceptIds?: string[]) => string;
  switchPlan: (id: string) => void;
  deletePlan: (id: string) => void;
  selectedPlanIds: string[];
  togglePlanConcept: (id: string) => void;
  addToPlan: (id: string) => void;
  googleCalendarToken: string | null;
  setGoogleCalendarToken: (token: string | null) => void;
}

const DEFAULT_PLANS: StudyPlan[] = [
  { id: 'default', name: 'My ML Study Plan', conceptIds: ['gd'] },
];

const AppStateContext = createContext<AppStateContextType>({
  lang: 'en',
  toggleLang: () => {},
  theme: 'light',
  toggleTheme: () => {},
  t: (k) => DICT.en[k],
  viewMode: 'guest',
  isSignedIn: false,
  toggleViewMode: () => {},
  plans: DEFAULT_PLANS,
  activePlan: DEFAULT_PLANS[0],
  activePlanId: 'default',
  createPlan: () => 'default',
  switchPlan: () => {},
  deletePlan: () => {},
  selectedPlanIds: ['gd'],
  togglePlanConcept: () => {},
  addToPlan: () => {},
  googleCalendarToken: null,
  setGoogleCalendarToken: () => {},
});

const LANG_KEY = 'mltheta_lang';
const THEME_KEY = 'mltheta_theme';
const PLAN_KEY = 'mltheta_plan_ids';
const PLANS_KEY = 'mltheta_plans_v1';
const ACTIVE_PLAN_KEY = 'mltheta_active_plan_v1';

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [viewMode, setViewMode] = useState<ViewMode>('guest');
  const [plans, setPlans] = useState<StudyPlan[]>(DEFAULT_PLANS);
  const [activePlanId, setActivePlanId] = useState<string>('default');
  const [googleCalendarToken, setGoogleCalendarToken] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
        document.documentElement.classList.toggle('dark', savedTheme === 'dark');
      }
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === 'en' || savedLang === 'bn') {
        setLang(savedLang);
        document.documentElement.lang = savedLang;
      }

      const savedPlans = localStorage.getItem(PLANS_KEY);
      if (savedPlans) {
        const parsed = JSON.parse(savedPlans);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPlans(parsed);
          const savedActive = localStorage.getItem(ACTIVE_PLAN_KEY);
          if (savedActive && parsed.some((p: StudyPlan) => p.id === savedActive)) {
            setActivePlanId(savedActive);
          } else {
            setActivePlanId(parsed[0].id);
          }
          return;
        }
      }

      // Migrate legacy single plan array if present
      const legacyPlan = localStorage.getItem(PLAN_KEY);
      if (legacyPlan) {
        const parsed = JSON.parse(legacyPlan);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPlans([{ id: 'default', name: 'My ML Study Plan', conceptIds: parsed }]);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistPlans = (nextPlans: StudyPlan[], nextActiveId?: string) => {
    try {
      localStorage.setItem(PLANS_KEY, JSON.stringify(nextPlans));
      if (nextActiveId) {
        localStorage.setItem(ACTIVE_PLAN_KEY, nextActiveId);
      }
    } catch {
      // ignore
    }
  };

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activePlanId) ?? plans[0] ?? DEFAULT_PLANS[0],
    [plans, activePlanId]
  );

  const toggleLang = () => {
    setLang((prev) => {
      const next: Lang = prev === 'en' ? 'bn' : 'en';
      document.documentElement.lang = next;
      try {
        localStorage.setItem(LANG_KEY, next);
        localStorage.setItem('mltheta:language', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleViewMode = () => {
    setViewMode((prev) => {
      const next: ViewMode = prev === 'guest' ? 'signed-in' : 'guest';
      if (next === 'guest') {
        setGoogleCalendarToken(null);
      }
      return next;
    });
  };

  const createPlan = (name: string, conceptIds: string[] = ['gd']) => {
    const id = `plan-${Date.now()}`;
    const trimmed = name.trim() || 'Untitled Plan';
    const nextPlan: StudyPlan = { id, name: trimmed, conceptIds };
    setPlans((prev) => {
      const next = [...prev, nextPlan];
      persistPlans(next, id);
      return next;
    });
    setActivePlanId(id);
    return id;
  };

  const switchPlan = (id: string) => {
    setActivePlanId(id);
    try {
      localStorage.setItem(ACTIVE_PLAN_KEY, id);
    } catch {
      // ignore
    }
  };

  const deletePlan = (id: string) => {
    setPlans((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((p) => p.id !== id);
      const nextActive = activePlanId === id ? next[0].id : activePlanId;
      setActivePlanId(nextActive);
      persistPlans(next, nextActive);
      return next;
    });
  };

  const updateActiveConcepts = (updater: (cur: string[]) => string[]) => {
    setPlans((prev) => {
      const next = prev.map((p) =>
        p.id === activePlan.id ? { ...p, conceptIds: updater(p.conceptIds) } : p
      );
      persistPlans(next);
      return next;
    });
  };

  const togglePlanConcept = (id: string) => {
    updateActiveConcepts((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };

  const addToPlan = (id: string) => {
    updateActiveConcepts((cur) => (cur.includes(id) ? cur : [...cur, id]));
  };

  const t = (key: DictKey) => DICT[lang][key] || DICT.en[key];

  return (
    <AppStateContext.Provider
      value={{
        lang,
        toggleLang,
        theme,
        toggleTheme,
        t,
        viewMode,
        isSignedIn: viewMode === 'signed-in',
        toggleViewMode,
        plans,
        activePlan,
        activePlanId: activePlan.id,
        createPlan,
        switchPlan,
        deletePlan,
        selectedPlanIds: activePlan.conceptIds,
        togglePlanConcept,
        addToPlan,
        googleCalendarToken,
        setGoogleCalendarToken,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  return useContext(AppStateContext);
}
