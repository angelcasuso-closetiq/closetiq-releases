import { useState, useRef, useEffect, ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Shirt, Layers, Sparkles, Plus, CalendarDays, ChevronDown, UserCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useT } from "@/i18n/LanguageContext";
import { LANGUAGES, type Lang } from "@/i18n/translations";

interface LayoutProps {
  children: ReactNode;
  title?: string;
  showAdd?: boolean;
  addHref?: string;
}

function LanguageSelector() {
  const { lang, setLang } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current = LANGUAGES.find((l) => l.code === lang)!;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleSelect = (code: Lang) => {
    setLang(code);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        data-testid="button-lang-toggle"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-xs font-semibold rounded-full border border-border px-3 py-1.5 bg-secondary text-secondary-foreground hover:bg-secondary/70 transition-colors"
        aria-label="Select language"
        aria-expanded={open}
      >
        <span>{current.flag}</span>
        <span className="text-foreground">{current.code.toUpperCase()}</span>
        <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-40 bg-background border border-border rounded-2xl shadow-xl overflow-hidden z-50"
            role="listbox"
          >
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                role="option"
                aria-selected={lang === l.code}
                data-testid={`lang-option-${l.code}`}
                onClick={() => handleSelect(l.code)}
                className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm transition-colors text-left ${
                  lang === l.code
                    ? "bg-primary/8 text-primary font-semibold"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                <span className="text-base">{l.flag}</span>
                <span>{l.label}</span>
                {lang === l.code && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Layout({ children, title, showAdd, addHref }: LayoutProps) {
  const [location] = useLocation();
  const { t } = useT();

  const navItems = [
    { href: "/", icon: Shirt, label: t.nav.closet },
    { href: "/outfits", icon: Layers, label: t.nav.lookbook },
    { href: "/calendar", icon: CalendarDays, label: t.nav.calendar },
    { href: "/assistant", icon: Sparkles, label: t.nav.aiStylist },
    { href: "/profile", icon: UserCircle, label: t.nav.profile },
  ];

  return (
    <div className="app-shell pb-24 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/50 px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
          {title || t.appName}
        </h1>
        <div className="flex items-center gap-2">
          <LanguageSelector />
          {showAdd && addHref && (
            <Link href={addHref} className="p-2 rounded-full bg-primary text-primary-foreground hover:scale-105 active:scale-95 transition-transform">
              <Plus className="w-5 h-5" />
            </Link>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 w-full max-w-md mx-auto bg-background/90 backdrop-blur-xl border-t border-border/50 px-6 py-4 z-50">
        <div className="flex items-center justify-between">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative flex flex-col items-center justify-center w-16 group"
              >
                <div className={`p-2 rounded-xl transition-colors duration-300 ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`}>
                  <item.icon className={`w-6 h-6 ${isActive ? 'fill-primary/10' : ''}`} />
                </div>
                <span className={`text-[10px] font-medium mt-1 transition-colors duration-300 leading-tight text-center ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                  {item.label}
                </span>
                {isActive && (
                  <motion.div
                    layoutId="bottom-nav-indicator"
                    className="absolute -top-4 w-8 h-1 bg-primary rounded-b-full"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
