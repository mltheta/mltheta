'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { DICT, type DictKey, type Lang } from '@/lib/i18n';

export type ViewMode = 'guest' | 'signed-in';

interface AppStateContextType {
  lang: Lang;
  toggleLang: () => void;
  t: (key: DictKey) => string;
  viewMode: ViewMode;
  isSignedIn: boolean;
  toggleViewMode: () => void;
  selectedPlanIds: string[];
  togglePlanConcept: (id: string) => void;
  addToPlan: (id: string) => void;
}

const AppStateContext = createContext<AppStateContextType>({
  lang: 'en',
  toggleLang: () => {},
  t: (k) => DICT.en[k],
  viewMode: 'guest',
  isSignedIn: false,
  toggleViewMode: () => {},
  selectedPlanIds: ['gd'],
  togglePlanConcept: () => {},
  addToPlan: () => {},
});

const LANG_KEY = 'mltheta_lang';
const PLAN_KEY = 'mltheta_plan_ids';

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('en');
  const [viewMode, setViewMode] = useState<ViewMode>('guest');
  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>(['gd']);

  useEffect(() => {
    try {
      const savedLang =
        localStorage.getItem(LANG_KEY) ||
        localStorage.getItem('mltheta:language') ||
        localStorage.getItem('ml204:language') ||
        localStorage.getItem('mlens:language');
      if (savedLang === 'en' || savedLang === 'bn') {
        setLang(savedLang);
        document.documentElement.lang = savedLang;
      }
      const savedPlan = localStorage.getItem(PLAN_KEY);
      if (savedPlan) {
        const parsed = JSON.parse(savedPlan);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSelectedPlanIds(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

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

  const toggleViewMode = () => {
    setViewMode((prev) => (prev === 'guest' ? 'signed-in' : 'guest'));
  };

  const persistPlan = (next: string[]) => {
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const togglePlanConcept = (id: string) => {
    setSelectedPlanIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      persistPlan(next);
      return next;
    });
  };

  const addToPlan = (id: string) => {
    setSelectedPlanIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      persistPlan(next);
      return next;
    });
  };

  const t = (key: DictKey) => DICT[lang][key] || DICT.en[key];

  return (
    <AppStateContext.Provider
      value={{
        lang,
        toggleLang,
        t,
        viewMode,
        isSignedIn: viewMode === 'signed-in',
        toggleViewMode,
        selectedPlanIds,
        togglePlanConcept,
        addToPlan,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  return useContext(AppStateContext);
}
