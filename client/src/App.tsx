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

// 💡 Movimos el Router aquí abajo para que esté "protegido"
function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="bg-muted min-h-screen">
          {/* El Switch debe estar directamente aquí para asegurar el contexto */}
          <Switch>
            <Route path="/" component={WardrobePage} />
            <Route path="/add" component={AddClothingPage} />
            <Route path="/outfits" component={OutfitsPage} />
            <Route path="/outfits/new" component={CreateOutfitPage} />
            <Route path="/calendar" component={CalendarPage} />
            <Route path="/assistant" component={AssistantPage} />
            <Route path="/profile" component={ProfilePage} />
            <Route component={NotFound} />
          </Switch>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
