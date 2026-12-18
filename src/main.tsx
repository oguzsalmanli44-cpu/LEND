import { StrictMode, Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

// If something unexpected breaks, show a friendly page instead of a blank screen.
class CrashScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    const lang = (() => { try { return localStorage.getItem("lend-lang") || "az"; } catch { return "az"; } })();
    const text = {
      az: ["Nəsə səhv getdi", "Səhifəni yeniləyin. Problem qalsa, bir az sonra yenidən cəhd edin.", "Yenilə"],
      ru: ["Что-то пошло не так", "Обновите страницу. Если не поможет, попробуйте чуть позже.", "Обновить"],
      en: ["Something went wrong", "Please reload the page. If it keeps happening, try again a bit later.", "Reload"],
    }[lang as "az" | "ru" | "en"] || [];
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: "'DM Sans','Inter',system-ui,sans-serif", background: "#F8F7F4", color: "#111", textAlign: "center" }}>
        <div style={{ maxWidth: "360px" }}>
          <div style={{ fontFamily: "'Fraunces','Lora',serif", fontSize: "40px", fontWeight: 700, marginBottom: "16px" }}>lend<span style={{ color: "#16A34A" }}>.</span></div>
          <h1 style={{ fontSize: "22px", marginBottom: "8px" }}>{text[0]}</h1>
          <p style={{ color: "#5B6170", lineHeight: 1.6, marginBottom: "20px" }}>{text[1]}</p>
          <button onClick={() => { location.hash = ""; location.reload(); }} style={{ background: "#111", color: "#fff", border: "none", borderRadius: "12px", padding: "12px 22px", fontSize: "15px", fontWeight: 600, cursor: "pointer" }}>{text[2]}</button>
        </div>
      </div>
    );
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CrashScreen>
      <App />
    </CrashScreen>
  </StrictMode>
);

// Register the service worker on the real website so LEND can be installed like an app.
if ("serviceWorker" in navigator && location.protocol === "https:" && document.querySelector('link[rel="manifest"]')) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
