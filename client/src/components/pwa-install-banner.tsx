import { usePwaInstall } from "@/hooks/use-pwa-install";

export function PwaInstallBanner() {
  const { showBanner, isIos, install, dismiss } = usePwaInstall();

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[998] p-3 pb-safe">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-xl p-4 max-w-md mx-auto">
        <div className="flex items-start gap-3">
          <img
            src="/icons/icon-192.png"
            alt="ClosetIQ"
            className="w-12 h-12 rounded-xl flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-zinc-900 dark:text-white text-sm">
              Instala ClosetIQ
            </p>
            {isIos ? (
              <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-0.5 leading-relaxed">
                Toca{" "}
                <span className="inline-flex items-center gap-0.5 font-medium text-zinc-700 dark:text-zinc-300">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="inline"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>{" "}
                  Compartir
                </span>{" "}
                y luego{" "}
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  "Añadir a inicio"
                </span>
              </p>
            ) : (
              <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-0.5">
                Acceso rápido desde tu pantalla de inicio, sin app store.
              </p>
            )}
          </div>
          <button
            onClick={dismiss}
            className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 flex-shrink-0 p-0.5"
            aria-label="Cerrar"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {!isIos && (
          <div className="flex gap-2 mt-3">
            <button
              onClick={dismiss}
              className="flex-1 py-2 text-xs font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              Ahora no
            </button>
            <button
              onClick={install}
              className="flex-1 py-2 text-xs font-bold text-white rounded-xl transition-colors"
              style={{ background: "linear-gradient(135deg, #7C3AED, #a855f7)" }}
            >
              Instalar app
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
