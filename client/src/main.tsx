import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { LanguageProvider } from "./i18n/LanguageContext";
import { ErrorBoundary } from "./components/error-boundary";
import { ClerkProvider } from "@clerk/clerk-react";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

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

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
