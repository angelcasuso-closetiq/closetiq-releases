import { Link } from "wouter";
import { Sparkles, Shirt, Wand2, CheckCircle2 } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { useClothes } from "@/hooks/use-clothes";

export function OnboardingScreen() {
  const { data: profile } = useProfile();
  const { data: clothes } = useClothes();

  const hasName = profile?.name && profile.name.trim().length > 0;
  const hasClothes = clothes && clothes.length > 0;
  const isNewUser = !hasName && !hasClothes;

  if (!isNewUser) return null;

  const steps = [
    {
      number: 1,
      icon: <Shirt className="w-6 h-6" />,
      title: "Completa tu perfil",
      subtitle: "Cuéntanos tu estilo preferido y tallas",
      href: "/profile",
      done: hasName,
    },
    {
      number: 2,
      icon: <Sparkles className="w-6 h-6" />,
      title: "Agrega tu primera prenda",
      subtitle: "Toma una foto y la IA la detectará automáticamente",
      href: "/add",
      done: hasClothes,
    },
    {
      number: 3,
      icon: <Wand2 className="w-6 h-6" />,
      title: "Genera tu primer outfit con IA",
      subtitle: "Deja que la IA cree combinaciones perfectas para ti",
      href: "/assistant",
      done: false,
    },
  ];

  return (
    <div className="px-4 py-6">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground mb-2">
          ¡Bienvenida a ClosetIQ! 👋
        </h2>
        <p className="text-muted-foreground text-sm px-4">
          Sigue estos 3 pasos para empezar a usar tu estilista con IA
        </p>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        {steps.map((step) => (
          <Link key={step.number} href={step.href}>
            <div className={`flex items-center gap-4 p-4 rounded-2xl border transition-all active:scale-95 ${
              step.done
                ? "bg-primary/5 border-primary/20"
                : "bg-card border-border"
            }`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                step.done ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
              }`}>
                {step.done ? <CheckCircle2 className="w-6 h-6" /> : step.icon}
              </div>
              <div className="flex-1">
                <p className={`font-semibold text-sm ${step.done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                  {step.title}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{step.subtitle}</p>
              </div>
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                step.done ? "border-primary bg-primary" : "border-border"
              }`}>
                {step.done && <CheckCircle2 className="w-4 h-4 text-primary-foreground" />}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Progress */}
      <div className="mt-6">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>Progreso</span>
          <span>{[hasName, hasClothes, false].filter(Boolean).length}/3 pasos</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${([hasName, hasClothes, false].filter(Boolean).length / 3) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
