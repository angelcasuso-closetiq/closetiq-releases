import { useState, useEffect } from "react";
import { SignIn } from "@clerk/clerk-react";

const features = [
  {
    icon: "✦",
    en: "AI Wardrobe Detection",
    es: "Detección IA de armario",
    desc_en: "Photo any garment — AI instantly identifies category, color, fabric & style",
    desc_es: "Fotografía cualquier prenda — la IA detecta categoría, color, tela y estilo",
  },
  {
    icon: "◈",
    en: "Personalized Outfits",
    es: "Outfits personalizados",
    desc_en: "Get outfit suggestions tailored to weather, occasion & your personal taste",
    desc_es: "Recibe sugerencias de outfits según el clima, ocasión y tu estilo personal",
  },
  {
    icon: "◉",
    en: "Style Calendar",
    es: "Calendario de estilo",
    desc_en: "Track your daily looks, avoid repeating outfits, build your style story",
    desc_es: "Registra tus looks diarios, evita repetir outfits y construye tu historia de estilo",
  },
  {
    icon: "✧",
    en: "AI Stylist",
    es: "Estilista con IA",
    desc_en: "Rate outfits, recreate Instagram looks, try on clothes virtually",
    desc_es: "Califica outfits, recrea looks de Instagram, pruébate ropa virtualmente",
  },
];

export default function LandingPage() {
  const [lang, setLang] = useState<"en" | "es">("es");
  const [showLogin, setShowLogin] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const t = {
    nav_login: lang === "en" ? "Sign in" : "Iniciar sesión",
    hero_tag: lang === "en" ? "AI-Powered Fashion" : "Moda con Inteligencia Artificial",
    hero_title_1: lang === "en" ? "Your wardrobe," : "Tu armario,",
    hero_title_2: lang === "en" ? "reinvented." : "reinventado.",
    hero_sub: lang === "en"
      ? "The AI stylist that organizes your clothes, creates perfect outfits and tracks your style — all in one place."
      : "El estilista con IA que organiza tu ropa, crea outfits perfectos y registra tu estilo — todo en un solo lugar.",
    cta: lang === "en" ? "Start free — 15 days" : "Empieza gratis — 15 días",
    cta_sub: lang === "en" ? "No credit card required" : "Sin tarjeta de crédito",
    features_title: lang === "en" ? "Everything you need" : "Todo lo que necesitas",
    trial_title: lang === "en" ? "15 days free, then $4.99/mo" : "15 días gratis, luego $4.99/mes",
    trial_sub: lang === "en"
      ? "Full access during trial. Cancel anytime."
      : "Acceso completo durante el trial. Cancela cuando quieras.",
    footer: lang === "en" ? "The AI stylist in your pocket." : "El estilista con IA en tu bolsillo.",
  };

  return (
    <div style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", background: "#0a0a0f", color: "#f5f0eb", minHeight: "100vh", overflowX: "hidden" }}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400&family=DM+Sans:wght@300;400;500&display=swap');
        @keyframes fadeUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmer { 0%,100% { opacity: 0.4; } 50% { opacity: 1; } }
        @keyframes float { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-12px); } }
        .fade-up { animation: fadeUp 0.8s ease forwards; }
        .fade-up-2 { animation: fadeUp 0.8s 0.2s ease both; }
        .fade-up-3 { animation: fadeUp 0.8s 0.4s ease both; }
        .fade-up-4 { animation: fadeUp 0.8s 0.6s ease both; }
        .shimmer { animation: shimmer 3s infinite; }
        .float { animation: float 4s ease-in-out infinite; }
        .gradient-text { background: linear-gradient(135deg, #c084fc, #f472b6, #fb7185); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .btn-primary { background: linear-gradient(135deg, #7c3aed, #a855f7, #ec4899); border: none; cursor: pointer; transition: all 0.3s; }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 20px 40px rgba(168,85,247,0.4); }
        .feature-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); transition: all 0.3s; }
        .feature-card:hover { background: rgba(168,85,247,0.08); border-color: rgba(168,85,247,0.3); transform: translateY(-4px); }
        .lang-btn { background: transparent; border: none; cursor: pointer; transition: all 0.2s; font-family: 'DM Sans', sans-serif; color: #f5f0eb; }
        .lang-btn.active { color: #c084fc; }
      `}</style>

      {/* NAV */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        padding: "20px 40px",
        background: scrolled ? "rgba(10,10,15,0.92)" : "transparent",
        backdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(255,255,255,0.06)" : "none",
        transition: "all 0.3s",
        display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #7c3aed, #ec4899)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>✦</div>
          <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" }}>ClosetIQ</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", gap: 4 }}>
            {(["es", "en"] as const).map(l => (
              <button key={l} onClick={() => setLang(l)} className={`lang-btn ${lang === l ? "active" : ""}`}
                style={{ padding: "4px 10px", fontSize: 12, fontWeight: 500, borderRadius: 4 }}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <button onClick={() => setShowLogin(true)} className="btn-primary"
            style={{ padding: "10px 24px", borderRadius: 50, color: "white", fontSize: 14, fontFamily: "'DM Sans', sans-serif", fontWeight: 500 }}>
            {t.nav_login}
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "120px 24px 80px", textAlign: "center", position: "relative" }}>
        <div style={{ position: "absolute", top: "20%", left: "10%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)", filter: "blur(40px)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: "20%", right: "10%", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(236,72,153,0.12) 0%, transparent 70%)", filter: "blur(40px)", pointerEvents: "none" }} />

        <div className="fade-up" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 20px", borderRadius: 50, background: "rgba(168,85,247,0.1)", border: "1px solid rgba(168,85,247,0.3)", fontSize: 12, letterSpacing: "0.15em", textTransform: "uppercase" as const, color: "#c084fc", marginBottom: 32, fontFamily: "'DM Sans', sans-serif", fontWeight: 500 }}>
          <span className="shimmer">✦</span> {t.hero_tag}
        </div>

        <h1 className="fade-up-2" style={{ fontSize: "clamp(52px, 10vw, 100px)", lineHeight: 1.0, fontWeight: 300, letterSpacing: "-0.03em", margin: "0 0 24px" }}>
          {t.hero_title_1}<br />
          <span className="gradient-text" style={{ fontStyle: "italic", fontWeight: 400 }}>{t.hero_title_2}</span>
        </h1>

        <p className="fade-up-3" style={{ fontSize: "clamp(16px, 2vw, 20px)", lineHeight: 1.7, maxWidth: 560, color: "rgba(245,240,235,0.6)", marginBottom: 48, fontFamily: "'DM Sans', sans-serif", fontWeight: 300 }}>
          {t.hero_sub}
        </p>

        <div className="fade-up-4" style={{ display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 12 }}>
          <button onClick={() => setShowLogin(true)} className="btn-primary"
            style={{ padding: "18px 48px", borderRadius: 50, color: "white", fontSize: 18, fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, letterSpacing: "0.02em" }}>
            {t.cta}
          </button>
          <span style={{ fontSize: 13, color: "rgba(245,240,235,0.4)", fontFamily: "'DM Sans', sans-serif" }}>{t.cta_sub}</span>
        </div>

        <div className="float" style={{ marginTop: 64, fontSize: 80 }}>👗</div>
      </section>

      {/* FEATURES */}
      <section style={{ padding: "100px 24px", maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <h2 style={{ fontSize: "clamp(36px, 6vw, 64px)", fontWeight: 300, letterSpacing: "-0.02em", margin: 0 }}>{t.features_title}</h2>
          <div style={{ width: 60, height: 1, background: "linear-gradient(90deg, transparent, #a855f7, transparent)", margin: "24px auto 0" }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 24 }}>
          {features.map((f, i) => (
            <div key={i} className="feature-card" style={{ padding: "36px 28px", borderRadius: 20 }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: "linear-gradient(135deg, rgba(124,58,237,0.3), rgba(236,72,153,0.3))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, marginBottom: 20, border: "1px solid rgba(168,85,247,0.2)" }}>{f.icon}</div>
              <h3 style={{ fontSize: 20, fontWeight: 500, marginBottom: 10 }}>{lang === "en" ? f.en : f.es}</h3>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: "rgba(245,240,235,0.5)", fontFamily: "'DM Sans', sans-serif", fontWeight: 300, margin: 0 }}>{lang === "en" ? f.desc_en : f.desc_es}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING CTA */}
      <section style={{ padding: "80px 24px", textAlign: "center" }}>
        <div style={{ maxWidth: 600, margin: "0 auto", padding: "60px 40px", borderRadius: 28, background: "linear-gradient(135deg, rgba(124,58,237,0.15), rgba(236,72,153,0.1))", border: "1px solid rgba(168,85,247,0.2)" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✦</div>
          <h2 style={{ fontSize: "clamp(28px, 5vw, 48px)", fontWeight: 300, letterSpacing: "-0.02em", margin: "0 0 16px" }}>{t.trial_title}</h2>
          <p style={{ fontSize: 16, color: "rgba(245,240,235,0.5)", marginBottom: 36, fontFamily: "'DM Sans', sans-serif", fontWeight: 300 }}>{t.trial_sub}</p>
          <button onClick={() => setShowLogin(true)} className="btn-primary"
            style={{ padding: "16px 44px", borderRadius: 50, color: "white", fontSize: 17, fontFamily: "'Cormorant Garamond', serif", fontWeight: 500 }}>
            {t.cta}
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ padding: "40px 24px", textAlign: "center", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg, #7c3aed, #ec4899)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>✦</div>
          <span style={{ fontSize: 18, fontWeight: 500 }}>ClosetIQ</span>
        </div>
        <p style={{ fontSize: 13, color: "rgba(245,240,235,0.3)", fontFamily: "'DM Sans', sans-serif", margin: 0 }}>{t.footer}</p>
        <div style={{ marginTop: 16, display: "flex", gap: 24, justifyContent: "center" }}>
          <a href="/terms" style={{ fontSize: 12, color: "rgba(245,240,235,0.3)", fontFamily: "'DM Sans', sans-serif", textDecoration: "none" }}>
            {lang === "en" ? "Terms of Service" : "Términos de Servicio"}
          </a>
          <a href="/privacy" style={{ fontSize: 12, color: "rgba(245,240,235,0.3)", fontFamily: "'DM Sans', sans-serif", textDecoration: "none" }}>
            {lang === "en" ? "Privacy Policy" : "Política de Privacidad"}
          </a>
          <a href="mailto:romerodoven@gmail.com" style={{ fontSize: 12, color: "rgba(245,240,235,0.3)", fontFamily: "'DM Sans', sans-serif", textDecoration: "none" }}>
            {lang === "en" ? "Contact" : "Contacto"}
          </a>
        </div>
      </footer>

      {/* LOGIN MODAL */}
      {showLogin && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setShowLogin(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ width: "100%", maxWidth: 440, borderRadius: 24, overflow: "hidden", background: "white", position: "relative" }}>
            <button onClick={() => setShowLogin(false)}
              style={{ position: "absolute", top: 16, right: 16, zIndex: 10, width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.1)", border: "none", cursor: "pointer", fontSize: 18 }}>×</button>
            <SignIn routing="hash" />
          </div>
        </div>
      )}
    </div>
  );
}
