import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { LanguageProvider } from "./i18n/LanguageContext";

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}
