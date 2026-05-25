import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { LanguageProvider } from "./i18n/LanguageContext";
import { ErrorBoundary } from "./components/error-boundary";
import { ClerkProvider } from "@clerk/clerk-react";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || import.meta.env.CLERK_PUBLISHABLE_KEY || "pk_test_ZGl2aW5lLW9zdHJpY2gtODEuY2xlcmsuYWNjb3VudHMuZGV2JA";

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(
    <ErrorBoundary>
      <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </ClerkProvider>
    </ErrorBoundary>,
  );
}
// Tue May  5 05:47:28 AM UTC 2026
// Tue May  5 05:56:31 AM UTC 2026
