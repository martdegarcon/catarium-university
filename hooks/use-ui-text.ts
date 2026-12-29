"use client";

import { useDictionary } from "@/hooks/use-dictionary";

const translations = {
  ru: (ru: string) => ru,
  en: (_ru: string, en: string) => en,
  zh: (_ru: string, _en: string, zh: string) => zh,
};

export function useUiText() {
  return translations[useDictionary().locale];
}
