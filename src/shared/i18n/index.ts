import { useCallback } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { SupportedLanguage, Translations } from "./types";
import { vi } from "./locales/vi";
import { en } from "./locales/en";

const dictionaries: Record<SupportedLanguage, Translations> = {
  vi,
  en,
};

interface LanguageState {
  language: SupportedLanguage;
  setLanguage: (language: SupportedLanguage) => void;
  toggleLanguage: () => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      // Mặc định luôn là tiếng Việt (vi)
      language: "vi",

      setLanguage: (language: SupportedLanguage) => {
        document.documentElement.lang = language;
        set({ language });
      },

      toggleLanguage: () => {
        const next = get().language === "vi" ? "en" : "vi";
        document.documentElement.lang = next;
        set({ language: next });
      },
    }),
    {
      name: "icams_language",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        const currentLang = state?.language || "vi";
        document.documentElement.lang = currentLang;
      },
    }
  )
);

// Nested key resolver helper (e.g., 'common.save', 'voiceProfiles.title')
function getNestedValue(obj: unknown, path: string): string | undefined {
  const keys = path.split(".");
  let current: unknown = obj;

  for (const key of keys) {
    if (current && typeof current === "object" && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return undefined;
    }
  }

  return typeof current === "string" ? current : undefined;
}

/**
 * Hook dịch thuật tiện lợi cho toàn bộ dự án
 */
export function useTranslation() {
  const { language, setLanguage, toggleLanguage } = useLanguageStore();

  const t = useCallback(
    (path: string, params?: Record<string, string | number>): string => {
      const dict = dictionaries[language] || dictionaries.vi;
      let translation = getNestedValue(dict, path);

      // Fallback sang tiếng Việt nếu ngôn ngữ hiện tại chưa có
      if (!translation && language !== "vi") {
        translation = getNestedValue(dictionaries.vi, path);
      }

      if (!translation) {
        return path;
      }

      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          translation = translation!.replace(new RegExp(`\\{${key}\\}`, "g"), String(value));
        });
      }

      return translation;
    },
    [language]
  );

  const tr = useCallback(
    (viText: string, enText: string): string => {
      return language === "en" ? enText : viText;
    },
    [language]
  );

  return {
    t,
    tr,
    language,
    isVietnamese: language === "vi",
    isEnglish: language === "en",
    setLanguage,
    toggleLanguage,
  };
}

export * from "./types";
