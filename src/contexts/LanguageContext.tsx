import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ROLES_I18N,
  UI_TEXT,
  getPhaseTitle,
  getTeamDisplay,
  interpolate,
  resolveServerMessage,
  type RoleCopy,
  type UiKey,
} from '../../shared/i18n.ts';
import type { Language, LocalizedMessage, Phase, RoleId, Team } from '../../shared/types.ts';

const LANG_STORAGE_KEY = 'mafia3zz0_lang';

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // ignore storage restriction
  }
  return 'en';
}

interface LanguageContextValue {
  lang: Language;
  isRtl: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: UiKey, params?: Record<string, string | number>) => string;
  tRole: (roleId: RoleId) => RoleCopy;
  tTeam: (team: Team) => string;
  tPhase: (phase: Phase, round: number) => string;
  formatMsg: (msg: LocalizedMessage | null | undefined, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage restriction
    }
  }, [lang]);

  const value = useMemo<LanguageContextValue>(() => {
    return {
      lang,
      isRtl: lang === 'ar',
      setLang: setLangState,
      toggleLang: () => setLangState((prev) => (prev === 'en' ? 'ar' : 'en')),
      t: (key, params) => interpolate(UI_TEXT[lang][key], params),
      tRole: (roleId) => ROLES_I18N[lang][roleId],
      tTeam: (team) => getTeamDisplay(lang, team),
      tPhase: (phase, round) => getPhaseTitle(lang, phase, round),
      formatMsg: (msg, fallback = '') => resolveServerMessage(lang, msg, fallback),
    };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

export const LanguageToggle: React.FC<{ lightMode?: boolean }> = ({ lightMode = false }) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={`inline-flex items-center rounded-lg border p-0.5 shrink-0 ${
        lightMode
          ? 'border-[#C4A876] bg-[#E5D7BA]'
          : 'border-[#D4A853]/30 bg-[#120A07]/90'
      }`}
      role="group"
      aria-label="Language switch"
      dir="ltr"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`min-h-[34px] px-2.5 rounded-md text-[11px] font-bold tracking-wide transition-colors whitespace-nowrap ${
          lang === 'en'
            ? lightMode
              ? 'bg-[#991B1B] text-[#F7F0DF]'
              : 'bg-[#D4A853] text-[#1A0E09]'
            : lightMode
              ? 'text-[#4A3222] hover:bg-[#D8C5A0]'
              : 'text-[#D6C7B2] hover:text-[#F7F0DF]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('ar')}
        className={`min-h-[34px] px-2.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
          lang === 'ar'
            ? lightMode
              ? 'bg-[#991B1B] text-[#F7F0DF]'
              : 'bg-[#D4A853] text-[#1A0E09]'
            : lightMode
              ? 'text-[#4A3222] hover:bg-[#D8C5A0]'
              : 'text-[#D6C7B2] hover:text-[#F7F0DF]'
        }`}
      >
        العربية
      </button>
    </div>
  );
};
