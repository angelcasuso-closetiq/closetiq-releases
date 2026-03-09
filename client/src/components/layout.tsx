import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Shirt, Layers, Sparkles, Plus, CalendarDays } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useT } from "@/i18n/LanguageContext";

interface LayoutProps {
  children: ReactNode;
  title?: string;
  showAdd?: boolean;
  addHref?: string;
}

export function Layout({ children, title, showAdd, addHref }: LayoutProps) {
  const [location] = useLocation();
  const { lang, setLang, t } = useT();

  const navItems = [
    { href: "/", icon: Shirt, label: t.nav.closet },
    { href: "/outfits", icon: Layers, label: t.nav.lookbook },
    { href: "/calendar", icon: CalendarDays, label: t.nav.calendar },
    { href: "/assistant", icon: Sparkles, label: t.nav.aiStylist },
  ];

  return (
    <div className="app-shell pb-24 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/50 px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
          {title || t.appName}
        </h1>
        <div className="flex items-center gap-2">
          {/* Language Toggle */}
          <button
            data-testid="button-lang-toggle"
            onClick={() => setLang(lang === "en" ? "es" : "en")}
            className="flex items-center gap-0.5 text-xs font-semibold rounded-full border border-border px-3 py-1.5 bg-secondary text-secondary-foreground hover:bg-secondary/70 transition-colors"
            aria-label="Toggle language"
          >
            <span className={lang === "en" ? "text-foreground" : "text-muted-foreground"}>EN</span>
            <span className="mx-0.5 text-muted-foreground/50">|</span>
            <span className={lang === "es" ? "text-foreground" : "text-muted-foreground"}>ES</span>
          </button>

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
                <span className={`text-[10px] font-medium mt-1 transition-colors duration-300 ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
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
