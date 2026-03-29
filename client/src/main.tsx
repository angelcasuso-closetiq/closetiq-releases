import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { LanguageProvider } from "./i18n/LanguageContext";

const container = document.getElementById("root");

if (container) {
  const root = createRoot(container);
  root.render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}
// AQUÍ NO DEBE HABER NADA MÁS. NI EXPORTS NI COMAS.
