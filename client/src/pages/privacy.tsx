import { useState } from "react";
import { Link } from "wouter";

export default function PrivacyPage() {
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
            <h1 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 48, fontWeight: 300, marginBottom: 8 }}>Política de Privacidad</h1>
            <p style={{ color: "rgba(245,240,235,0.4)", marginBottom: 8 }}>Última actualización: Mayo 2026</p>
            <p style={{ color: "rgba(245,240,235,0.4)", marginBottom: 48 }}>Responsable: Ángel Romero | romerodoven@gmail.com</p>
            {[
              ["1. ¿Qué datos recopilamos?", "Datos de cuenta (nombre, email via Clerk), fotos de prendas que subes, datos de uso (outfits, looks, preferencias), datos de pago procesados por Lemon Squeezy (no almacenamos datos de tarjeta), y datos técnicos (IP, dispositivo, logs)."],
              ["2. ¿Para qué usamos tus datos?", "Para brindarte el servicio de armario con IA, procesar pagos, mejorar recomendaciones de outfits, enviarte notificaciones de cuenta y cumplir obligaciones legales."],
              ["3. ¿Con quién compartimos tus datos?", "Solo con proveedores esenciales: Clerk (autenticación), Cloudinary (imágenes), OpenAI (análisis IA), Lemon Squeezy (pagos), Replit (hosting). No vendemos ni compartimos tus datos con terceros para publicidad."],
              ["4. Almacenamiento y Seguridad", "Datos en servidores seguros. Imágenes en Cloudinary con acceso protegido. HTTPS en todas las comunicaciones. Datos retenidos mientras tu cuenta esté activa."],
              ["5. Tus Derechos", "Tienes derecho a acceder, rectificar, eliminar y portar tus datos, y a oponerte a su procesamiento. Escríbenos a romerodoven@gmail.com para ejercer estos derechos."],
              ["6. Cookies", "Usamos cookies esenciales para autenticación. No usamos cookies de seguimiento o publicidad."],
              ["7. Menores de Edad", "ClosetIQ no está dirigido a menores de 13 años. Contáctanos si crees que un menor ha creado una cuenta."],
              ["8. Cambios", "Te notificaremos por email ante cambios significativos en esta política."],
              ["9. Contacto", "romerodoven@gmail.com"],
            ].map(([title, body]) => (
              <div key={title} style={{ marginBottom: 32, borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 32 }}>
                <h2 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 24, fontWeight: 500, marginBottom: 12, color: "#c084fc" }}>{title}</h2>
                <p style={{ lineHeight: 1.8, color: "rgba(245,240,235,0.7)", fontSize: 15 }}>{body}</p>
              </div>
            ))}
          </div>
        ) : (
          <div>
            <h1 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 48, fontWeight: 300, marginBottom: 8 }}>Privacy Policy</h1>
            <p style={{ color: "rgba(245,240,235,0.4)", marginBottom: 8 }}>Last updated: May 2026</p>
            <p style={{ color: "rgba(245,240,235,0.4)", marginBottom: 48 }}>Responsible: Ángel Romero | romerodoven@gmail.com</p>
            {[
              ["1. What Data Do We Collect?", "Account data (name, email via Clerk), clothing photos you upload, usage data (outfits, looks, preferences), payment data processed by Lemon Squeezy (we don't store card details), and technical data (IP, device, logs)."],
              ["2. How Do We Use Your Data?", "To provide the AI wardrobe service, process payments, improve outfit recommendations, send account notifications, and comply with legal obligations."],
              ["3. Who Do We Share Data With?", "Only with essential providers: Clerk (auth), Cloudinary (images), OpenAI (AI analysis), Lemon Squeezy (payments), Replit (hosting). We do not sell or share your data with third parties for advertising."],
              ["4. Storage and Security", "Data on secure servers. Images on Cloudinary with protected access. HTTPS on all communications. Data retained while your account is active."],
              ["5. Your Rights", "You have the right to access, rectify, delete, and port your data, and to object to its processing. Email us at romerodoven@gmail.com to exercise these rights."],
              ["6. Cookies", "We use essential cookies for authentication. We do not use tracking or advertising cookies."],
              ["7. Minors", "ClosetIQ is not directed at children under 13. Contact us if you believe a minor has created an account."],
              ["8. Changes", "We will notify you by email of significant changes to this policy."],
              ["9. Contact", "romerodoven@gmail.com"],
            ].map(([title, body]) => (
              <div key={title} style={{ marginBottom: 32, borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 32 }}>
                <h2 style={{ fontFamily: "'Cormorant Garamond'", fontSize: 24, fontWeight: 500, marginBottom: 12, color: "#c084fc" }}>{title}</h2>
                <p style={{ lineHeight: 1.8, color: "rgba(245,240,235,0.7)", fontSize: 15 }}>{body}</p>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: 48, paddingTop: 24, borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 24 }}>
          <Link href="/terms" style={{ color: "#c084fc", fontSize: 14 }}>{lang === "en" ? "Terms of Service" : "Términos de Servicio"}</Link>
          <Link href="/" style={{ color: "rgba(245,240,235,0.4)", fontSize: 14 }}>{lang === "en" ? "← Back to home" : "← Volver al inicio"}</Link>
        </div>
      </div>
    </div>
  );
}
