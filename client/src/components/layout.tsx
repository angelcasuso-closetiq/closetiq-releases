import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Shirt, Layers, Sparkles, Plus, CalendarDays } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface LayoutProps {
  children: ReactNode;
  title?: string;
  showAdd?: boolean;
  addHref?: string;
}

export function Layout({ children, title, showAdd, addHref }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", icon: Shirt, label: "Closet" },
    { href: "/outfits", icon: Layers, label: "Lookbook" },
    { href: "/calendar", icon: CalendarDays, label: "Calendar" },
    { href: "/assistant", icon: Sparkles, label: "AI Stylist" },
  ];

  return (
    <div className="app-shell pb-24 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/50 px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
          {title || "ClosetIQ"}
        </h1>
        {showAdd && addHref && (
          <Link href={addHref} className="p-2 rounded-full bg-primary text-primary-foreground hover:scale-105 active:scale-95 transition-transform">
            <Plus className="w-5 h-5" />
          </Link>
        )}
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
