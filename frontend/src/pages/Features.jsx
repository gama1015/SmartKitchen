import { Link } from "react-router-dom";
import logoImage from "../assets/branding/smart-kitchen-logo1.png";

export default function Features() {
  const features = [
    {
      icon: "🥬",
      title: "Gestionare inteligentă a stocurilor",
      text: "Monitorizezi ingredientele disponibile, cantitățile, unitățile de măsură și produsele care se apropie de expirare.",
    },
    {
      icon: "🍳",
      title: "Rețete pe baza ingredientelor existente",
      text: "Aplicația îți arată ce poți găti folosind ingredientele deja disponibile în bucătărie.",
    },
    {
      icon: "📅",
      title: "Planificare mese",
      text: "Organizezi meniuri pentru zilele următoare și ai o imagine clară asupra ingredientelor necesare.",
    },
    {
      icon: "🛒",
      title: "Listă de cumpărături",
      text: "Generezi automat lista de produse lipsă, pe baza planului de mese sau a rețetelor selectate.",
    },
    {
      icon: "⏰",
      title: "Alerte pentru expirare",
      text: "Identifici rapid ingredientele care expiră curând și poți reduce risipa alimentară.",
    },
    {
      icon: "👨‍🍳",
      title: "Suport pentru HoReCa și familii",
      text: "Platforma poate fi folosită atât în gospodării, cât și în contexte profesionale precum restaurante sau catering.",
    },
  ];

  return (
    <div className="features-page">
      <style>{`
        * {
          box-sizing: border-box;
        }

        html,
        body,
        #root {
          margin: 0;
          min-height: 100%;
          font-family: Inter, Arial, sans-serif;
        }

        .features-page {
          height: 100vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background:
            radial-gradient(circle at top left, #dff7ef 0%, transparent 34%),
            radial-gradient(circle at top right, rgba(14, 166, 111, 0.10), transparent 30%),
            linear-gradient(90deg, #eef8f3 0%, #f5f8fc 100%);
          color: #07192f;
        }

        .features-header {
          height: 70px;
          flex: 0 0 70px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          padding: 0 14px;
          background: linear-gradient(
            90deg,
            #cfded9 0%,
            #dce9e5 50%,
            #cfded9 100%
          );
          border-bottom: 1px solid rgba(14,166,111,0.28);
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
        }

        .features-brand {
          justify-self: start;
          display: flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
        }

        .features-logo-box {
          width: 52px;
          height: 52px;
          border-radius: 16px;
          overflow: hidden;
          box-shadow:
            0 0 10px rgba(14,166,111,0.18),
            0 0 16px rgba(14,166,111,0.08);
        }

        .features-logo-box img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .features-logo-text {
          line-height: 1.05;
        }

        .features-logo-text h1 {
          margin: 0;
          font-size: 24px;
          font-weight: 900;
          letter-spacing: -0.4px;
          color: #07192f;
        }

        .features-logo-text p {
          margin: 3px 0 0;
          font-size: 14px;
          color: #0ea66f;
          font-weight: 800;
        }

        .features-header-title {
          justify-self: center;
          font-size: 16px;
          font-weight: 900;
          color: #0b6f56;
          background: rgba(255,255,255,0.42);
          border: 1px solid rgba(14,166,111,0.16);
          padding: 9px 18px;
          border-radius: 999px;
          box-shadow: 0 10px 24px rgba(15,23,42,0.05);
        }

        .features-back {
          justify-self: end;
          text-decoration: none;
          color: #0ea66f;
          font-weight: 900;
          background: white;
          border: 1px solid rgba(14,166,111,0.20);
          padding: 11px 18px;
          border-radius: 999px;
          box-shadow: 0 12px 26px rgba(15,23,42,0.07);
          transition: 0.2s ease;
        }

        .features-back:hover {
          transform: translateY(-2px);
          color: #07192f;
        }

        .features-scroll {
          flex: 1;
          overflow-y: auto;
          padding: 28px 60px 18px;
        }

        .features-hero {
          text-align: center;
          max-width: 900px;
          margin: 0 auto 32px;
        }

        .features-hero h1 {
          font-size: clamp(34px, 3.5vw, 54px);
          line-height: 0.95;
          letter-spacing: -1.8px;
          margin: 0 0 10px;
        }

        .features-hero h1 span {
          color: #0ea66f;
        }

        .features-hero p {
          font-size: 18px;
          color: #64748b;
          font-weight: 650;
          line-height: 1.55;
          margin: 0;
        }

        .features-grid {
          max-width: 1180px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px 22px;
        }

        .feature-card {
          min-height: 180px;
          padding: 20px 22px;
          border-radius: 24px;
          background: rgba(255,255,255,0.80);
          border: 1px solid rgba(226,232,240,0.95);
          box-shadow: 0 22px 48px rgba(15,23,42,0.08);
          backdrop-filter: blur(14px);
          transition: 0.22s ease;
        }

        .feature-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 28px 64px rgba(15,23,42,0.13);
          border-color: rgba(14,166,111,0.30);
        }

        .feature-top {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 10px;
        }

        .feature-icon {
          width: 54px;
          height: 54px;
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 28px;
          margin-bottom: 0;
          flex-shrink: 0;
          background: linear-gradient(135deg, #ecfbf4, #ffffff);
          box-shadow:
            inset 0 0 0 1px rgba(14,166,111,0.10),
            0 10px 20px rgba(14,166,111,0.13);
        }

        .feature-card h2 {
          font-size: 20px;
          line-height: 1.15;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .feature-card p {
          font-size: 14.5px;
          line-height: 1.42;
          color: #64748b;
          font-weight: 600;
          margin: 0;
        }

        .features-cta {
          max-width: 1180px;
          margin: 22px auto 0;
          border-radius: 28px;
          padding: 24px 34px;
          background: linear-gradient(135deg, #07192f, #0f766e);
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          box-shadow: 0 26px 60px rgba(7,25,47,0.20);
        }

        .features-cta h2 {
          font-size: 27px;
          margin: 0 0 6px;
        }

        .features-cta p {
          color: rgba(255,255,255,0.78);
          font-weight: 650;
          margin: 0;
        }

        .features-cta a {
          text-decoration: none;
          background: #ffffff;
          color: #07192f;
          font-weight: 950;
          padding: 13px 22px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .features-footer {
          width: 100%;
          height: 60px;
          flex: 0 0 60px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          align-content: center;
          padding: 0 28px;
          background: linear-gradient(
            90deg,
            #dfe9e6 0%,
            #e8f0ee 50%,
            #dfe9e6 100%
          );
          border-top: 1px solid rgba(14,166,111,0.22);
          box-shadow: 0 -10px 30px rgba(15,23,42,0.045);
        }

        .features-footer-left {
          justify-self: start;
          color: #07192f;
          font-size: 14px;
          font-weight: 700;
        }

        .features-footer-left strong {
          font-weight: 900;
        }

        .features-footer-center {
          justify-self: center;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: 0.55px;
          color: #123b68;
          font-family: Georgia, "Times New Roman", serif;
          font-style: italic;
          position: relative;
          top: -1px;
          text-shadow:
            0 4px 10px rgba(18, 59, 104, 0.10),
            0 0 16px rgba(18, 59, 104, 0.06);
        }

        .features-footer-right {
          justify-self: end;
          color: #475569;
          font-size: 14px;
          font-weight: 700;
        }

        .features-footer-right a {
          margin-left: 6px;
          color: #0369a1;
          text-decoration: none;
          font-weight: 900;
        }

        .features-footer-right a:hover {
          color: #0ea66f;
        }

        @media (max-width: 1000px) {
          .features-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .features-header {
            grid-template-columns: 1fr;
            height: auto;
            gap: 12px;
            padding: 14px;
          }

          .features-brand,
          .features-header-title,
          .features-back {
            justify-self: center;
          }

          .features-cta {
            flex-direction: column;
            align-items: flex-start;
          }
        }

        @media (max-width: 650px) {
          .features-scroll {
            padding: 38px 18px 42px;
          }

          .features-grid {
            grid-template-columns: 1fr;
          }

          .features-hero h1 {
            font-size: 42px;
          }

          .features-footer {
            grid-template-columns: 1fr;
            height: auto;
            padding: 14px;
            gap: 8px;
            text-align: center;
          }

          .features-footer-left,
          .features-footer-center,
          .features-footer-right {
            justify-self: center;
          }

          .features-footer-center {
            font-size: 18px;
          }
        }
      `}</style>

      <header className="features-header">
        <Link to="/" className="features-brand">
          <div className="features-logo-box">
            <img src={logoImage} alt="Smart Kitchen Logo" />
          </div>

          <div className="features-logo-text">
            <h1>Smart Kitchen</h1>
            <p>Meal Intelligence</p>
          </div>
        </Link>

        <div className="features-header-title">
          Platforma inteligentă pentru bucătăria digitală
        </div>

        <Link to="/" className="features-back">
          Înapoi la pagina principală
        </Link>
      </header>

      <main className="features-scroll">
        <section className="features-hero">
          <h1>
            Funcționalități create pentru
            <br />
            <span>control, economie și eficiență</span>
          </h1>

          <p>
            Smart Kitchen combină gestiunea ingredientelor, planificarea
            meselor, rețetele inteligente și reducerea risipei într-o singură
            platformă modernă.
          </p>
        </section>

        <section className="features-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.title}>
              <div className="feature-top">
                <div className="feature-icon">{feature.icon}</div>
                <h2>{feature.title}</h2>
              </div>

              <p>{feature.text}</p>
            </article>
          ))}
        </section>

        <section className="features-cta">
          <div>
            <h2>Transformă bucătăria într-un sistem inteligent.</h2>
            <p>
              Planifică mai bine, folosește ingredientele eficient și gătește
              cu mai puțină risipă.
            </p>
          </div>

          <Link to="/register">Creează cont</Link>
        </section>
      </main>

      <footer className="features-footer">
        <div className="features-footer-left">
          © 2026 — <strong>Smart Kitchen</strong> v1.0
        </div>

        <div className="features-footer-center">
          Cook smarter... Waste less...
        </div>

        <div className="features-footer-right">
          Contact:
          <a href="mailto:marius.gascan@stud.ubbcluj.ro">
            marius.gascan@stud.ubbcluj.ro
          </a>
        </div>
      </footer>
    </div>
  );
}