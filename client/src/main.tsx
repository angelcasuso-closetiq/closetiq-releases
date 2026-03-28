import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// 👇 AGREGA ESTA LÍNEA
import { LanguageProvider } from "@/i18n/LanguageContext";

createRoot(document.getElementById("root")!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
