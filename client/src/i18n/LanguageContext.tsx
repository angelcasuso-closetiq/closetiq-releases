import { createContext, useContext, useState, ReactNode } from "react";
import { translations, type Lang, type Translations } from "./translations";

const STORAGE_KEY = "closetiq-lang";

type LanguageContextType = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Translations;
};

const LanguageContext = createContext<LanguageContextType>({
  lang: "en",
  setLang: () => {},
  t: translations["en"],
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as Lang | null;
      if (stored && stored in translations) return stored;
    } catch {}
    return "en";
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {}
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

// Cambiamos el nombre de la función para "despertar" a la app
export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    // Si sigue fallando, devolvemos esto para que la pantalla NO sea blanca
    return { lang: "en", setLang: () => {}, t: translations["en"] };
  }
  return context;
}

// Mantenemos useT solo para que no explote el resto, pero que use la lógica nueva
export const useT = useTranslation;
