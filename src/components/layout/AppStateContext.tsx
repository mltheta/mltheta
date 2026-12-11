'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DICT, type DictKey, type Lang } from '@/lib/i18n';
import { getCanonicalPlanId } from '@/lib/planner';

export type ViewMode = 'guest' | 'signed-in';
export type ThemeMode = 'light' | 'dark';

export interface PlanScheduleConfig {
  startDate?: string;
  time?: string;
  minutes?: number;
  sessionsPerWeek?: number;
  daysOfWeek?: number[];
}

export interface StudyPlan {
  id: string;
  name: string;
  conceptIds: string[];
  schedule?: PlanScheduleConfig;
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
  createPlan: (name: string, conceptIds?: string[], schedule?: PlanScheduleConfig) => string;
  switchPlan: (id: string) => void;
  renamePlan: (id: string, name: string) => void;
  deletePlan: (id: string) => void;
  selectedPlanIds: string[];
  togglePlanConcept: (id: string) => void;
  addToPlan: (id: string) => void;
  setPlanConcepts: (ids: string[]) => void;
  updatePlanSchedule: (patch: Partial<PlanScheduleConfig>) => void;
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
  renamePlan: () => {},
  deletePlan: () => {},
  selectedPlanIds: ['gd'],
  togglePlanConcept: () => {},
  addToPlan: () => {},
  setPlanConcepts: () => {},
  updatePlanSchedule: () => {},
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
    setViewMode((prev) => (prev === 'guest' ? 'signed-in' : 'guest'));
  };

  const createPlan = (
    name: string,
    conceptIds: string[] = ['gd'],
    schedule?: PlanScheduleConfig
  ) => {
    const id = `plan-${Date.now()}`;
    const trimmed = name.trim() || 'Untitled Plan';
    const normalized = Array.from(new Set(conceptIds.map(getCanonicalPlanId)));
    const nextPlan: StudyPlan = { id, name: trimmed, conceptIds: normalized, schedule };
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

  const renamePlan = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setPlans((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, name: trimmed } : p));
      persistPlans(next);
      return next;
    });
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
    const canonical = getCanonicalPlanId(id);
    updateActiveConcepts((cur) => {
      const normalized = cur.map(getCanonicalPlanId);
      return normalized.includes(canonical)
        ? normalized.filter((x) => x !== canonical)
        : [...normalized, canonical];
    });
  };

  const addToPlan = (id: string) => {
    const canonical = getCanonicalPlanId(id);
    updateActiveConcepts((cur) => {
      const normalized = cur.map(getCanonicalPlanId);
      return normalized.includes(canonical) ? normalized : [...normalized, canonical];
    });
  };

  const setPlanConcepts = (ids: string[]) => {
    const normalized = Array.from(new Set(ids.map(getCanonicalPlanId)));
    updateActiveConcepts(() => normalized);
  };

  const updatePlanSchedule = (patch: Partial<PlanScheduleConfig>) => {
    setPlans((prev) => {
      const next = prev.map((p) =>
        p.id === activePlan.id
          ? { ...p, schedule: { ...p.schedule, ...patch } }
          : p
      );
      persistPlans(next);
      return next;
    });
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
        renamePlan,
        deletePlan,
        selectedPlanIds: activePlan.conceptIds,
        togglePlanConcept,
        addToPlan,
        setPlanConcepts,
        updatePlanSchedule,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  return useContext(AppStateContext);
}
