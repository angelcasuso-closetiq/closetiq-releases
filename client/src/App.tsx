import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SignIn, useAuth, SignOutButton } from "@clerk/clerk-react";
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
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm space-y-4">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground">✨ ClosetIQ</h1>
            <p className="text-muted-foreground mt-2">
              Tu estilista personal con IA
            </p>
          </div>
          <SignIn routing="hash" />
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/" component={WardrobePage} />
      <Route path="/add" component={AddClothingPage} />
      <Route path="/outfits" component={OutfitsPage} />
      <Route path="/outfits/new" component={CreateOutfitPage} />
      <Route path="/calendar" component={CalendarPage} />
      <Route path="/assistant" component={AssistantPage} />
      <Route path="/profile" component={ProfilePage} />
      <Route path="/plans" component={PlansPage} />
      <Route component={NotFound} />
    </Switch>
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
