import { Layout } from "@/components/layout";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { usePlan, daysLeftInTrial } from "@/hooks/use-plan";
import { useAuth } from "@clerk/clerk-react";
import { useState } from "react";
import { getClerkToken, getClerkUserId } from "@/lib/queryClient";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}
import { Check, Crown, Zap } from "lucide-react";
import { motion } from "framer-motion";

const FREE_FEATURES = [
  "Acceso completo por 15 días",
  "Todas las funciones Premium incluidas",
  "Sin límite de prendas ni outfits",
  "Sin tarjeta de crédito requerida",
];

const AFTER_TRIAL_FEATURES = [
  "Máx 10 prendas en tu armario",
  "Máx 2 outfits guardados",
  "Sin acceso a IA Estilista",
  "Actualiza a Premium para continuar",
];

const PREMIUM_FEATURES = [
  "Prendas ilimitadas",
  "Outfits ilimitados",
  "Calendario completo",
  "IA Estilista completa incluida",
  "Galería de inspiración ilimitada",
  "Soporte prioritario",
];

export default function PlansPage() {
  const { data: planData } = usePlan();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ email: user?.primaryEmailAddress?.emailAddress || "" }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch (err) {
      alert("Error al procesar. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Planes">
      <div className="px-6 py-6 pb-32 space-y-6">

        {/* Back button */}
        <button onClick={() => navigate("/profile")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm">Volver</span>
        </button>

        {/* Header */}
        <div className="text-center space-y-2 pt-2">
          <h2 className="text-2xl font-bold">Elige tu plan</h2>
          <p className="text-muted-foreground text-sm">Desbloquea todo el potencial de ClosetIQ</p>
          {planData?.plan === "trial" && (
            <div className="inline-block bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full">
              ⏳ {daysLeftInTrial(planData.trialEndsAt)} días de prueba restantes
            </div>
          )}
        </div>

        {/* Free Plan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border-2 border-border rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold">Prueba gratuita 15 días</h3>
              <p className="text-muted-foreground text-sm">Acceso completo por 15 días</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold">$0</p>
              <p className="text-xs text-muted-foreground">para siempre</p>
            </div>
          </div>
          <div className="space-y-2">
            {(planData?.plan === "free" ? AFTER_TRIAL_FEATURES : FREE_FEATURES).map((f, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                <Check className="w-4 h-4 text-muted-foreground shrink-0" />
                {f}
              </div>
            ))}
          </div>
          {planData?.plan === "free" && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center">
              <p className="text-xs text-amber-700 font-semibold">⏰ Tu periodo de prueba ha vencido</p>
              <p className="text-xs text-amber-600 mt-1">Suscríbete a Premium para continuar</p>
            </div>
          )}
          {planData?.plan === "free" && (
            <div className="w-full py-3 rounded-2xl bg-secondary text-center text-sm font-semibold text-muted-foreground">
              Plan actual
            </div>
          )}
        </motion.div>

        {/* Premium Plan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-3xl p-6 space-y-4 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Crown className="w-5 h-5 text-yellow-300" />
                <span className="text-xs font-bold text-yellow-300 uppercase tracking-wide">Recomendado</span>
              </div>
              <h3 className="text-lg font-bold text-white">Plan Premium</h3>
              <p className="text-white/70 text-sm">Todo ilimitado</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-white">$4.99</p>
              <p className="text-xs text-white/70">por mes</p>
            </div>
          </div>
          <div className="space-y-2">
            {PREMIUM_FEATURES.map((f, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-yellow-300 shrink-0" />
                {f}
              </div>
            ))}
          </div>
          {planData?.plan === "premium" ? (
            <div className="w-full py-3 rounded-2xl bg-white/20 text-center text-sm font-bold text-white">
              👑 Plan actual
            </div>
          ) : (
            <button onClick={handleSubscribe} disabled={loading} className="w-full py-3 rounded-2xl bg-white text-purple-600 font-bold text-sm flex items-center justify-center gap-2">
              <Zap className="w-4 h-4" />
              {loading ? "Procesando..." : "Suscribirse — $4.99/mes"}
            </button>
          )}
        </motion.div>

        {/* Note */}
        <p className="text-center text-xs text-muted-foreground px-4">
          Cancela cuando quieras. Sin compromisos.
        </p>

      </div>
    </Layout>
  );
}
