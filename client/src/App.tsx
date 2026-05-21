import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SignIn, useAuth, SignOutButton } from "@clerk/clerk-react";
import { usePlan, daysLeftInTrial } from "@/hooks/use-plan";
import { Link } from "wouter";
import { useEffect, useState } from "react";
import { setClerkToken, setClerkUserId } from "@/lib/queryClient";
import NotFound from "@/pages/not-found";
import WardrobePage from "@/pages/wardrobe";
import AddClothingPage from "@/pages/add-clothing";
import OutfitsPage from "@/pages/outfits";
import CreateOutfitPage from "@/pages/create-outfit";
import AssistantPage from "@/pages/assistant";
import CalendarPage from "@/pages/calendar";
import ProfilePage from "@/pages/profile";
import PlansPage from "@/pages/plans";
import AdminPage from "@/pages/admin";


function TrialBanner() {
  const { data: planData } = usePlan();
  if (!planData || planData.plan !== "trial") return null;
  const days = daysLeftInTrial(planData.trialEndsAt);
  if (days > 3) return null;
  return (
    <div className="fixed top-0 left-0 right-0 z-[999] bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-2 flex items-center justify-between shadow-lg">
      <div className="flex items-center gap-2">
        <span className="text-lg">⏳</span>
        <p className="text-sm font-semibold">
          {days === 0
            ? "¡Tu periodo de prueba vence hoy!"
            : `Tu prueba vence en ${days} día${days === 1 ? "" : "s"}`}
        </p>
      </div>
      <Link href="/plans" className="bg-white text-orange-500 font-bold text-xs px-3 py-1.5 rounded-full shrink-0">
        Ver planes
      </Link>
    </div>
  );
}

function ProtectedApp() {
  const { isSignedIn, isLoaded, getToken, userId } = useAuth();
  const [tokenReady, setTokenReady] = useState(false); // ← NUEVO

  useEffect(() => {
    if (isSignedIn && userId) {
      setClerkUserId(userId);
      // Funciona aunque el token sea null
      getToken()
        .then((token) => {
          setClerkToken(token);
          setTokenReady(true); // siempre activar aunque token sea null
        })
        .catch(() => {
          setTokenReady(true); // activar igual si falla
        });
      const interval = setInterval(() => {
        getToken()
          .then((token) => setClerkToken(token))
          .catch(() => {});
      }, 50000);
      return () => clearInterval(interval);
    } else if (isLoaded && !isSignedIn) {
      setClerkToken(null);
      setClerkUserId(null);
      setTokenReady(false);
    }
  }, [isSignedIn, userId, getToken, isLoaded]);

  if (!isLoaded || (isSignedIn && !tokenReady)) {
    // ← NUEVO: esperar token
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-screen flex flex-col" style={{background: "linear-gradient(135deg, #2d1b69 0%, #7c3aed 40%, #db2777 75%, #f9a8d4 100%)"}}>
        <div className="flex-1 flex flex-col items-center justify-center px-6 pt-12 pb-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl mb-4 shadow-2xl" style={{background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)"}}>
              <span className="text-4xl">✨</span>
            </div>
            <h1 className="text-4xl font-bold text-white tracking-tight">ClosetIQ</h1>
            <p className="text-white/80 mt-2 text-lg">Tu estilista personal con IA</p>
          </div>
          <div className="w-full max-w-sm space-y-3 mb-8">
            {[
              { icon: "👗", title: "Organiza tu armario", desc: "Escanea y cataloga tus prendas con IA" },
              { icon: "✨", title: "Outfits perfectos", desc: "Combina looks con inteligencia artificial" },
              { icon: "📅", title: "Calendario de estilo", desc: "Registra tus looks diarios" },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-4 rounded-2xl px-4 py-3" style={{background: "rgba(255,255,255,0.12)", backdropFilter: "blur(10px)"}}>
                <span className="text-2xl">{f.icon}</span>
                <div>
                  <p className="text-white font-semibold text-sm">{f.title}</p>
                  <p className="text-white/70 text-xs">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="px-4 pb-8 flex justify-center">
          <div className="w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl" style={{background: "rgba(255,255,255,0.95)"}}>
            <SignIn routing="hash" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <TrialBanner />
      <Switch>
      <Route path="/" component={WardrobePage} />
      <Route path="/add" component={AddClothingPage} />
      <Route path="/outfits" component={OutfitsPage} />
      <Route path="/outfits/new" component={CreateOutfitPage} />
      <Route path="/calendar" component={CalendarPage} />
      <Route path="/assistant" component={AssistantPage} />
      <Route path="/profile" component={ProfilePage} />
      <Route path="/plans" component={PlansPage} />
      <Route path="/admin" component={AdminPage} />
      <Route component={NotFound} />
    </Switch>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="bg-muted min-h-screen">
          <ProtectedApp />
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
