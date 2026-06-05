import { Layout } from "@/components/layout";
import { useLocation } from "wouter";
import { ArrowLeft, Check, Crown, Zap, X, Shield, RefreshCw, Star } from "lucide-react";
import { usePlan, daysLeftInTrial } from "@/hooks/use-plan";
import { useAuth } from "@clerk/clerk-react";
import { useState } from "react";
import { getClerkToken, getClerkUserId } from "@/lib/queryClient";
import { motion } from "framer-motion";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}

const COMPARE = [
  { feature: "Prendas en armario", free: "Máx 10", premium: "Ilimitadas" },
  { feature: "Outfits guardados", free: "Máx 2", premium: "Ilimitados" },
  { feature: "IA Estilista", free: false, premium: true },
  { feature: "Generador de outfits", free: false, premium: true },
  { feature: "Virtual try-on", free: false, premium: true },
  { feature: "Recrea looks con foto", free: false, premium: true },
  { feature: "Calendario de outfits", free: false, premium: true },
  { feature: "Galería de inspiración", free: false, premium: true },
  { feature: "Soporte prioritario", free: false, premium: true },
];

export default function PlansPage() {
  const { data: planData } = usePlan();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const days = daysLeftInTrial(planData?.trialEndsAt ?? null);
  const isUrgent = planData?.plan === "trial" && days <= 3;
  const isExpired = planData?.plan === "free";
  const isPremium = planData?.plan === "premium";

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ email: user?.primaryEmailAddress?.emailAddress || "", plan: "monthly" }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch {
      alert("Error al procesar. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const faqs = [
    { q: "¿Puedo cancelar cuando quiera?", a: "Sí, cancelas en cualquier momento sin penalización. Tu acceso Premium continúa hasta el fin del periodo pagado." },
    { q: "¿Qué pasa con mis datos si cancelo?", a: "Tus prendas y outfits se conservan. Solo pasas al plan Free con las limitaciones correspondientes." },
    { q: "¿Hay descuento anual?", a: "Próximamente lanzaremos el plan anual con 2 meses gratis. ¡Mantente atenta!" },
    { q: "¿Cómo funciona el pago?", a: "El pago es seguro a través de Mercado Pago. Aceptamos tarjetas de crédito, débito y otros medios de pago locales." },
  ];

  return (
    <Layout title="Planes">
      <div className="px-4 py-6 pb-32 space-y-6 max-w-lg mx-auto">

        {/* Back */}
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground">
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm">Volver</span>
        </button>

        {/* Header */}
        <div className="text-center space-y-3">
          <h2 className="text-2xl font-bold">Elige tu plan</h2>
          <p className="text-muted-foreground text-sm">Desbloquea todo el potencial de ClosetIQ</p>

          {isUrgent && (
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center gap-2 bg-orange-500 text-white text-xs font-bold px-4 py-2 rounded-full"
            >
              ⚡ {days === 0 ? "¡Tu prueba vence hoy!" : `Solo ${days} día${days === 1 ? "" : "s"} de prueba restantes`}
            </motion.div>
          )}

          {isExpired && (
            <div className="inline-flex items-center gap-2 bg-red-500/10 text-red-600 text-xs font-bold px-4 py-2 rounded-full">
              ⏰ Tu periodo de prueba ha vencido
            </div>
          )}

          {isPremium && (
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-bold px-4 py-2 rounded-full">
              👑 Estás en Premium — ¡gracias!
            </div>
          )}
        </div>

        {/* Premium Card */}
        {!isPremium && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative bg-gradient-to-br from-violet-500 to-purple-700 rounded-3xl p-6 space-y-5 shadow-2xl overflow-hidden"
          >
            {/* Glow */}
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />

            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Crown className="w-5 h-5 text-yellow-300" />
                  <span className="text-xs font-bold text-yellow-300 uppercase tracking-widest">Recomendado</span>
                </div>
                <h3 className="text-xl font-bold text-white">Plan Premium</h3>
                <p className="text-white/70 text-sm">Todo ilimitado, sin restricciones</p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-bold text-white">S/ 14.90</p>
                <p className="text-xs text-white/70">por mes</p>
              </div>
            </div>

            {/* Features */}
            <div className="grid grid-cols-2 gap-2">
              {["Prendas ilimitadas", "Outfits ilimitados", "IA Estilista completa", "Virtual try-on", "Recrea looks", "Calendario", "Galería inspiración", "Soporte prioritario"].map((f, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-white">
                  <Check className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                  {f}
                </div>
              ))}
            </div>

            {/* CTA */}
            <button
              onClick={handleSubscribe}
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-white text-purple-700 font-bold text-base flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform"
            >
              <Zap className="w-5 h-5" />
              {loading ? "Procesando..." : "Suscribirse — S/ 14.90/mes"}
            </button>

            {/* Trust */}
            <div className="flex items-center justify-center gap-4 text-white/60 text-xs">
              <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> Pago seguro</span>
              <span className="flex items-center gap-1"><RefreshCw className="w-3 h-3" /> Cancela cuando quieras</span>
            </div>
          </motion.div>
        )}

        {isPremium && (
          <div className="bg-gradient-to-br from-violet-500 to-purple-700 rounded-3xl p-6 text-center">
            <Crown className="w-12 h-12 text-yellow-300 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-white mb-1">¡Eres Premium! 👑</h3>
            <p className="text-white/70 text-sm">Tienes acceso completo a todas las funciones</p>
          </div>
        )}

        {/* Comparison Table */}
        <div className="bg-card border border-border rounded-3xl overflow-hidden">
          <div className="grid grid-cols-3 bg-secondary/50 px-4 py-3 text-xs font-bold text-muted-foreground">
            <span>Función</span>
            <span className="text-center">Free</span>
            <span className="text-center text-primary">Premium</span>
          </div>
          {COMPARE.map((row, i) => (
            <div key={i} className={`grid grid-cols-3 px-4 py-3 text-xs ${i % 2 === 0 ? "" : "bg-secondary/20"}`}>
              <span className="text-foreground font-medium">{row.feature}</span>
              <span className="text-center">
                {typeof row.free === "boolean" ? (
                  row.free ? <Check className="w-4 h-4 text-green-500 mx-auto" /> : <X className="w-4 h-4 text-muted-foreground/40 mx-auto" />
                ) : (
                  <span className="text-muted-foreground">{row.free}</span>
                )}
              </span>
              <span className="text-center">
                {typeof row.premium === "boolean" ? (
                  row.premium ? <Check className="w-4 h-4 text-primary mx-auto" /> : <X className="w-4 h-4 text-muted-foreground/40 mx-auto" />
                ) : (
                  <span className="text-primary font-semibold">{row.premium}</span>
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Testimonials */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-center text-muted-foreground uppercase tracking-wide">Lo que dicen nuestras usuarias</h3>
          {[
            { name: "Sofia M.", text: "¡La IA me ayudó a descubrir combinaciones que nunca hubiera pensado! Vale cada centavo.", stars: 5 },
            { name: "Camila R.", text: "Organicé todo mi armario en una tarde. El try-on virtual es increíble.", stars: 5 },
          ].map((t, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-1 mb-2">
                {Array(t.stars).fill(0).map((_, j) => <Star key={j} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />)}
              </div>
              <p className="text-sm text-foreground italic">"{t.text}"</p>
              <p className="text-xs text-muted-foreground mt-2 font-semibold">— {t.name}</p>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-center text-muted-foreground uppercase tracking-wide">Preguntas frecuentes</h3>
          {faqs.map((faq, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-left"
              >
                {faq.q}
                <span className="text-muted-foreground">{openFaq === i ? "−" : "+"}</span>
              </button>
              {openFaq === i && (
                <div className="px-4 pb-3 text-xs text-muted-foreground">{faq.a}</div>
              )}
            </div>
          ))}
        </div>

        {!isPremium && (
          <button
            onClick={handleSubscribe}
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-base flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <Zap className="w-5 h-5" />
            {loading ? "Procesando..." : "Empezar Premium — S/ 14.90/mes"}
          </button>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Cancela cuando quieras · Sin compromisos · Pago seguro
        </p>

      </div>
    </Layout>
  );
}
