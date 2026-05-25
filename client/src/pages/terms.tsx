import { useState } from "react";
import { Link } from "wouter";

export default function TermsPage() {
  const [lang, setLang] = useState<"en" | "es">("es");
  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#0a0a0f", color: "#f5f0eb", minHeight: "100vh", padding: "40px 24px" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=DM+Sans:wght@300;400;500&display=swap');`}</style>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 48 }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "#f5f0eb" }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, #7c3aed, #ec4899)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>✦</div>
            <span style={{ fontFamily: "'Cormorant Garamond'", fontSize: 20, fontWeight: 600 }}>ClosetIQ</span>
          </Link>
          <div style={{ display: "flex", gap: 8 }}>
            {(["es","en"] as const).map(l => (
              <button key={l} onClick={() => setLang(l)} style={{ background: lang===l ? "rgba(168,85,247,0.2)" : "transparent", border: "1px solid rgba(168,85,247,0.3)", color: lang===l ? "#c084fc" : "rgba(245,240,235,0.5)", padding: "4px 12px", borderRadius: 20, cursor: "pointer", fontSize: 12 }}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>

        {lang === "es" ? (
          <div>
            <h1 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 48, fontWeight: 300, marginBottom: 8 }}>Términos de Servicio</h1>
            <p style={{ color: "rgba(245,240,235,0.4)", marginBottom: 48 }}>Última actualización: Mayo 2026</p>
            {[
              ["1. Aceptación de los Términos", "Al registrarte y usar ClosetIQ, aceptas estos Términos de Servicio. Si no estás de acuerdo, no uses la aplicación."],
              ["2. Descripción del Servicio", "ClosetIQ es una aplicación de organización de armario con inteligencia artificial que permite catalogar prendas, generar outfits personalizados, registrar looks diarios y acceder a herramientas de estilismo con IA."],
              ["3. Planes y Pagos", "Período de prueba: 15 días gratuitos con acceso completo. Plan Gratuito: después del trial, acceso limitado (máx. 10 prendas, 2 outfits, sin IA Estilista). Plan Premium: $4.99 USD/mes con acceso ilimitado. Los pagos se procesan a través de Lemon Squeezy. Puedes cancelar en cualquier momento. No se realizan reembolsos por períodos parciales."],
              ["4. Cuenta de Usuario", "Debes tener al menos 13 años. Eres responsable de la seguridad de tu cuenta. No puedes compartirla con otras personas. Nos reservamos el derecho de suspender cuentas que violen estos términos."],
              ["5. Contenido del Usuario", "Las fotos que subes son tuyas y mantienes todos los derechos. Al subirlas, nos otorgas licencia limitada para procesarlas con IA. No subas contenido ilegal u ofensivo."],
              ["6. Uso de Inteligencia Artificial", "ClosetIQ usa OpenAI GPT-4o para analizar imágenes y generar recomendaciones. Las sugerencias son orientativas y no constituyen asesoramiento profesional."],
              ["7. Limitación de Responsabilidad", "ClosetIQ se proporciona 'tal cual'. No garantizamos disponibilidad ininterrumpida. No somos responsables por pérdida de datos o daños indirectos."],
              ["8. Modificaciones", "Podemos modificar estos términos en cualquier momento con notificación por email."],
              ["9. Ley Aplicable", "Estos términos se rigen por las leyes de la República del Perú."],
              ["10. Contacto", "romerodoven@gmail.com"],
            ].map(([title, body]) => (
              <div key={title} style={{ marginBottom: 32, borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 32 }}>
                <h2 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 24, fontWeight: 500, marginBottom: 12, color: "#c084fc" }}>{title}</h2>
                <p style={{ lineHeight: 1.8, color: "rgba(245,240,235,0.7)", fontSize: 15 }}>{body}</p>
              </div>
            ))}
          </div>
        ) : (
          <div>
            <h1 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 48, fontWeight: 300, marginBottom: 8 }}>Terms of Service</h1>
            <p style={{ color: "rgba(245,240,235,0.4)", marginBottom: 48 }}>Last updated: May 2026</p>
            {[
              ["1. Acceptance of Terms", "By registering and using ClosetIQ, you agree to these Terms of Service. If you disagree, please do not use the application."],
              ["2. Description of Service", "ClosetIQ is an AI-powered wardrobe organizer that allows you to catalog clothing, generate personalized outfits, track daily looks, and access AI styling tools."],
              ["3. Plans and Payments", "Free Trial: 15 days of full access. Free Plan: after trial, limited access (max 10 items, 2 outfits, no AI Stylist). Premium Plan: $4.99 USD/month with unlimited access. Payments processed via Lemon Squeezy. Cancel anytime. No refunds for partial months."],
              ["4. User Account", "You must be at least 13 years old. You are responsible for your account security. You may not share your account. We reserve the right to suspend accounts violating these terms."],
              ["5. User Content", "Photos you upload belong to you. By uploading, you grant us a limited license to process them with AI. Do not upload illegal or offensive content."],
              ["6. Artificial Intelligence", "ClosetIQ uses OpenAI GPT-4o to analyze images and generate recommendations. Suggestions are for guidance only and do not constitute professional advice."],
              ["7. Limitation of Liability", "ClosetIQ is provided 'as is.' We do not guarantee uninterrupted availability. We are not liable for data loss or indirect damages."],
              ["8. Modifications", "We may modify these terms at any time with email notification."],
              ["9. Governing Law", "These terms are governed by the laws of the Republic of Peru."],
              ["10. Contact", "romerodoven@gmail.com"],
            ].map(([title, body]) => (
              <div key={title} style={{ marginBottom: 32, borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 32 }}>
                <h2 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 24, fontWeight: 500, marginBottom: 12, color: "#c084fc" }}>{title}</h2>
                <p style={{ lineHeight: 1.8, color: "rgba(245,240,235,0.7)", fontSize: 15 }}>{body}</p>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: 48, paddingTop: 24, borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 24 }}>
          <Link href="/privacy" style={{ color: "#c084fc", fontSize: 14 }}>{lang === "en" ? "Privacy Policy" : "Política de Privacidad"}</Link>
          <Link href="/" style={{ color: "rgba(245,240,235,0.4)", fontSize: 14 }}>{lang === "en" ? "← Back to home" : "← Volver al inicio"}</Link>
        </div>
      </div>
    </div>
  );
}
