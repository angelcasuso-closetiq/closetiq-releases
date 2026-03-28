import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Pages
import WardrobePage from "@/pages/wardrobe";
import AddClothingPage from "@/pages/add-clothing";
import OutfitsPage from "@/pages/outfits";
import CreateOutfitPage from "@/pages/create-outfit";
import AssistantPage from "@/pages/assistant";
import CalendarPage from "@/pages/calendar";
import ProfilePage from "@/pages/profile";

function Router() {
  return (
    <Switch>
      <Route path="/" component={WardrobePage} />
      <Route path="/add" component={AddClothingPage} />
      <Route path="/outfits" component={OutfitsPage} />
      <Route path="/outfits/new" component={CreateOutfitPage} />
      <Route path="/calendar" component={CalendarPage} />
      <Route path="/assistant" component={AssistantPage} />
      <Route path="/profile" component={ProfilePage} />
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

import { LanguageProvider } from "@/i18n/LanguageContext";

function App() {
  return (
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <div className="bg-muted min-h-screen">
            <Router />
          </div>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </LanguageProvider>
  );
}

export default App;
