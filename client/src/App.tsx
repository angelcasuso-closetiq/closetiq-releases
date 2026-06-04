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
import LandingPage from "@/pages/landing";
import AdminPage from "@/pages/admin";
import TermsPage from "@/pages/terms";
import { PwaInstallBanner } from "@/components/pwa-install-banner";
import PrivacyPage from "@/pages/privacy";


function TrialBanner() {
  const { data: planData } = usePlan();
  if (!planData || planData.plan !== "trial") return null;
  const days = daysLeftInTrial(planData.trialEndsAt);
  if (!planData.trialEndsAt) return null;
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
      <Switch>
        <Route path="/terms" component={TermsPage} />
        <Route path="/privacy" component={PrivacyPage} />
        <Route component={LandingPage} />
      </Switch>
    );
  }

  return (
    <>
      <TrialBanner />
      <PwaInstallBanner />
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
      <Route path="/terms" component={TermsPage} />
      <Route path="/privacy" component={PrivacyPage} />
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
