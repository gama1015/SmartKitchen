import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import heroImage from "../assets/smart-kitchen-hero.png";
import logoImage from "../assets/branding/smart-kitchen-logo1.png";

export default function PublicHome() {
  const today = new Date();

  const formattedDate = today.toLocaleDateString("ro-RO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const getWeekNumber = (date) => {
    const d = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    );

    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);

    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));

    return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  };

  const weekNumber = getWeekNumber(today);

  const [stats, setStats] = useState({
    recipes: 0,
    ingredients: 0,
    cuisines: 0,
    users: 0,
  });

  useEffect(() => {
    fetch("http://localhost:5000/public-stats")
      .then((res) => res.json())
      .then((data) => {
        setStats({
          recipes: data.recipes || 0,
          ingredients: data.ingredients || 0,
          cuisines: data.cuisines || 0,
          users: data.users || 0,
        });
      })
      .catch((err) => {
        console.error("Eroare la încărcarea statisticilor publice:", err);
      });
  }, []);

  return (
    <div className="sk-public-page">
      <style>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        html,
        body,
        #root {
          min-height: 100%;
          overflow-x: hidden;
          font-family: Inter, Arial, sans-serif;
          background: #f4f8fb;
        }

        .sk-public-page {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          overflow-x: hidden;
          background:
            radial-gradient(circle at top left, #dff7ef 0%, transparent 34%),
            radial-gradient(circle at top right, rgba(14, 166, 111, 0.08), transparent 28%),
            linear-gradient(90deg, #eef8f3 0%, #f5f8fc 100%);
        }

      .sk-navbar {
  width: 100%;
  height: 70px;
  flex: 0 0 70px;
  background: linear-gradient(
    90deg,
    #cfded9 0%,
    #dce9e5 50%,
    #cfded9 100%
  );
  border-bottom: 1px solid rgba(14,166,111,0.28);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  position: sticky;
  top: 0;
  z-index: 999;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
}

        .sk-logo-area {
          display: flex;
          align-items: center;
          gap: 6px;
          text-decoration: none;
        }

        .sk-logo-box {
          width: 52px;
          height: 52px;
          border-radius: 16px;
          overflow: hidden;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow:
            0 0 10px rgba(14,166,111,0.18),
            0 0 16px rgba(14,166,111,0.08);
        }

        .sk-logo-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .sk-logo-text {
          line-height: 1.05;
        }

        .sk-logo-text h1 {
          font-size: 24px;
          font-weight: 900;
          letter-spacing: -0.4px;
          color: #07192f;
          display: flex;
          align-items: center;
          gap: 6px;
        }    

        .sk-logo-text p {
          font-size: 16px;
          color: #0ea66f;
          font-weight: 800;
          margin-top: 3px;
        }

        .sk-nav-links {
          display: flex;
          align-items: center;
          gap: 34px;
        }

        .sk-nav-links a {
          text-decoration: none;
          color: #14263d;
          font-weight: 700;
          font-size: 13px;
          transition: 0.2s ease;
        }

        .sk-nav-links a:hover {
          color: #0ea66f;
        }

        .sk-nav-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .sk-btn {
          border: none;
          cursor: pointer;
          transition: 0.2s ease;
          font-weight: 800;
          font-size: 13px;
        }

        .sk-btn:hover {
          transform: translateY(-2px);
        }

        .sk-btn-login {
          background: white;
          border: 1px solid #d5dde7;
          color: #0c1b30;
          border-radius: 14px;
          padding: 10px 22px;
        }

        .sk-btn-register {
          background: linear-gradient(135deg, #0ea66f, #17c17f);
          color: white;
          border-radius: 14px;
          padding: 10px 24px;
          box-shadow: 0 10px 22px rgba(14,166,111,0.24);
        }

        .sk-hero {
          width: 100%;
          max-width: 1680px;
          margin: 0 auto;
          padding: 10px 28px 0;
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          flex: 1;
        }

        .sk-title {
          text-align: center;
        }

        .sk-title h1 {
          font-size: clamp(31px, 3.1vw, 49px);
          font-weight: 950;
          line-height: 0.95;
          letter-spacing: -1.4px;
        }

        .sk-title-dark {
          color: #06162d;
        }

        .sk-title-green {
          color: #0ea66f;
        }

        .sk-title p {
          margin-top: 10px;
          font-size: clamp(15px, 1.22vw, 19px);
          color: #8b98ad;
          font-weight: 700;
        }

        .sk-date-row {
          margin-top: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          font-size: 14px;
          color: #5d6d84;
        }

        .sk-date-row strong {
          color: #07192f;
        }

        .sk-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #12b878;
        }

        .sk-divider {
          position: relative;
          width: 100%;
          max-width: 1040px;
          height: 20px;
          margin: 18px auto 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .sk-divider::before {
          content: "";
          width: 100%;
          height: 3px;
          border-radius: 999px;
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(14,166,111,0.06) 10%,
            rgba(14,166,111,0.34) 28%,
            rgba(52,211,153,0.82) 50%,
            rgba(14,166,111,0.34) 72%,
            rgba(14,166,111,0.06) 90%,
            transparent 100%
          );
          box-shadow:
            0 0 8px rgba(14,166,111,0.16),
            0 0 18px rgba(14,166,111,0.08);
        }

        .sk-divider::after {
          content: "";
          position: absolute;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #34d399;
          box-shadow:
            0 0 10px rgba(52,211,153,0.45),
            0 0 22px rgba(14,166,111,0.20);
        }

        .sk-hero-showcase {
          display: grid;
          grid-template-columns: 170px minmax(0, 1320px) 170px;
          gap: 18px;
          align-items: center;
          justify-content: center;
          width: 100%;
        }

        .sk-side-stats {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .sk-side-stats-left {
          align-items: flex-end;
        }

        .sk-side-stats-right {
          align-items: flex-start;
        }

        .sk-stat-card {
          width: 175px;
          min-height: 118px;
          padding: 18px 16px;
          border-radius: 24px;
          background: rgba(255, 255, 255, 0.78);
          border: 1px solid rgba(226, 232, 240, 0.95);
          box-shadow: 0 18px 44px rgba(15, 23, 42, 0.09);
          backdrop-filter: blur(14px);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          transition: 0.22s ease;
        }

        .sk-stat-card:hover {
          transform: translateY(-4px) scale(1.01);
          box-shadow: 0 24px 54px rgba(15, 23, 42, 0.13);
        }

        .sk-stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 16px;
          background: linear-gradient(135deg, #ecfbf4, #ffffff);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          margin-bottom: 12px;
          box-shadow:
            inset 0 0 0 1px rgba(14,166,111,0.10),
            0 8px 18px rgba(14,166,111,0.16);
        }

        .sk-stat-card strong {
          display: block;
          font-size: 34px;
          color: #06162d;
          line-height: 1;
          letter-spacing: -1px;
        }

        .sk-stat-card span {
          display: block;
          margin-top: 7px;
          color: #5f6f84;
          font-size: 14px;
          font-weight: 750;
          line-height: 1.3;
        }

        .sk-hero-image-wrap {
          width: 100%;
          height: min(69vh, 690px);
          min-height: 515px;
          border-radius: 24px;
          overflow: hidden;
          position: relative;
          background: #071226;
          box-shadow:
            0 32px 80px rgba(5,15,35,0.22),
            0 12px 30px rgba(5,15,35,0.12);
        }

        .sk-hero-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center bottom;
          display: block;
          border-radius: 24px;
          position: relative;
          z-index: 1;
        }

        .sk-gears-overlay {
          position: absolute;
          z-index: 6;
          top: 26%;
          left: 10%;
          transform: translate(-50%, -50%) scale(0.93);
          width: 230px;
          height: 195px;
          pointer-events: none;
        }

        .sk-gear {
          position: absolute;
          color: #10b981;
          line-height: 1;
          filter:
            drop-shadow(0 0 8px rgba(16, 185, 129, 0.9))
            drop-shadow(0 0 20px rgba(16, 185, 129, 0.5));
          opacity: 0.93;
        }

        .sk-gear svg {
          width: 100%;
          height: 100%;
          display: block;
        }

        .sk-gear-1 {
          width: 112px;
          height: 112px;
          top: 6px;
          left: 54px;
          animation: skSpin 9s linear infinite;
        }

        .sk-gear-2 {
          width: 90px;
          height: 90px;
          bottom: 2px;
          left: 12px;
          animation: skSpinReverse 6s linear infinite;
        }

        .sk-gear-3 {
          width: 84px;
          height: 84px;
          bottom: 2px;
          right: 34px;
          animation: skSpin 5s linear infinite;
        }

        .sk-energy-flow {
          position: absolute;
          z-index: 5;
          top: 29%;
          left: 6.5%;
          width: 300px;
          height: 6px;
          background: linear-gradient(
            90deg,
            rgba(16,185,129,0) 0%,
            rgba(16,185,129,0.78) 34%,
            rgba(146,255,201,1) 50%,
            rgba(16,185,129,0.78) 66%,
            rgba(16,185,129,0) 100%
          );
          transform: translateY(-50%) rotate(1.5deg);
          border-radius: 999px;
          filter: blur(0.35px);
          opacity: 0.72;
          pointer-events: none;
          box-shadow:
            0 0 10px rgba(16,185,129,0.42),
            0 0 22px rgba(16,185,129,0.18);
          animation: skEnergyPulse 2.2s ease-in-out infinite;
        }

        @keyframes skSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes skSpinReverse {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }

        @keyframes skEnergyPulse {
          0% {
            opacity: 0.28;
            transform: translateY(-50%) rotate(1.5deg) scaleX(0.78);
          }
          50% {
            opacity: 0.95;
            transform: translateY(-50%) rotate(1.5deg) scaleX(1);
          }
          100% {
            opacity: 0.28;
            transform: translateY(-50%) rotate(1.5deg) scaleX(0.78);
          }
        }

        .sk-footer {
          width: 100%;
          height: 56px;
          flex: 0 0 56px;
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

        .sk-footer-left {
          justify-self: start;
          color: #475569;
          font-size: 14px;
          font-weight: 700;
        }

       .sk-footer-left strong {
  color: #07192f;
  font-weight: 700;
}

        .sk-footer-center {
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

        .sk-footer-right {
          justify-self: end;
          color: #475569;
          font-size: 14px;
          font-weight: 700;
        }

        .sk-footer-right a {
          margin-left: 6px;
          color: #0369a1;
          text-decoration: none;
          font-weight: 900;
          transition: 0.2s ease;
        }

        .sk-footer-right a:hover {
          color: #0ea66f;
        }

        @media (max-width: 1350px) {
          .sk-hero-showcase {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .sk-side-stats {
            flex-direction: row;
            justify-content: center;
            flex-wrap: wrap;
          }

          .sk-side-stats-left,
          .sk-side-stats-right {
            align-items: center;
          }

          .sk-hero-image-wrap {
            max-width: 1280px;
            margin: 0 auto;
            height: min(60vh, 590px);
            min-height: 430px;
          }
        }

        @media (max-width: 900px) {
          .sk-navbar {
            padding: 0 16px;
          }

          .sk-nav-links {
            display: none;
          }

          .sk-logo-text h1 {
            font-size: 15px;
          }

          .sk-logo-text p {
            font-size: 10px;
          }

          .sk-app-version {
            font-size: 9px;
            padding: 1px 5px;
          }

          .sk-nav-actions {
            gap: 8px;
          }

          .sk-btn-login,
          .sk-btn-register {
            padding: 9px 14px;
          }

          .sk-title h1 {
            font-size: 42px;
          }

          .sk-title p {
            font-size: 18px;
          }

          .sk-date-row {
            flex-direction: column;
            gap: 5px;
          }

          .sk-dot {
            display: none;
          }

          .sk-hero-image-wrap {
            height: 340px;
            min-height: 310px;
          }

          .sk-gears-overlay,
          .sk-energy-flow {
            display: none;
          }

          .sk-stat-card {
            width: 155px;
            min-height: 110px;
          }

          .sk-footer {
            grid-template-columns: 1fr;
            height: auto;
            padding: 14px;
            gap: 8px;
            text-align: center;
          }

          .sk-footer-left,
          .sk-footer-center,
          .sk-footer-right {
            justify-self: center;
          }

          .sk-footer-center {
            font-size: 18px;
          }
        }
      `}</style>

      <header className="sk-navbar">
        <Link to="/" className="sk-logo-area">
          <div className="sk-logo-box">
            <img
              src={logoImage}
              alt="Smart Kitchen Logo"
              className="sk-logo-image"
            />
          </div>

          <div className="sk-logo-text">
            <h1>
              <h1>Smart Kitchen</h1>
            </h1>
            <p>Meal Intelligence</p>
          </div>
        </Link>

        <nav className="sk-nav-links">
  <Link to="/features">Funcționalități</Link>
  <Link to="/how-it-works">Cum funcționează</Link>
  <Link to="/solutions">Pentru cine este</Link>
  <Link to="/about">Despre noi</Link>
</nav>

        <div className="sk-nav-actions">
          <Link to="/login">
            <button className="sk-btn sk-btn-login">Login</button>
          </Link>

          <Link to="/register">
            <button className="sk-btn sk-btn-register">Creează cont</button>
          </Link>
        </div>
      </header>

      <main className="sk-hero">
        <div className="sk-title">
          <h1>
            <span className="sk-title-dark">Smart </span>
            <span className="sk-title-green">Kitchen</span>
          </h1>

          <p>Platforma inteligentă pentru bucătăria ta.</p>
        </div>

        <div className="sk-date-row">
          <span>Today is:</span>
          <strong>{formattedDate}</strong>
          <div className="sk-dot"></div>
          <strong>Week {weekNumber}</strong>
        </div>

        <div className="sk-divider"></div>

        <section className="sk-hero-showcase">
          <div className="sk-side-stats sk-side-stats-left">
            <StatCard
              icon="📚"
              value={`${stats.recipes}+`}
              label="rețete în bibliotecă"
            />

            <StatCard
              icon="🥬"
              value={`${stats.ingredients}+`}
              label="ingrediente gestionate"
            />
          </div>

          <div className="sk-hero-image-wrap">
            <img
              src={heroImage}
              alt="Smart Kitchen Hero"
              className="sk-hero-image"
            />

            <div className="sk-energy-flow"></div>

            <div className="sk-gears-overlay">
              <Gear className="sk-gear sk-gear-1" />
              <Gear className="sk-gear sk-gear-2" />
              <Gear className="sk-gear sk-gear-3" />
            </div>
          </div>

          <div className="sk-side-stats sk-side-stats-right">
            <StatCard
              icon="👨‍🍳"
              value={stats.cuisines}
              label="bucătării diferite"
            />

            <StatCard
              icon="👥"
              value={`${stats.users}+`}
              label="utilizatori activi"
            />
          </div>
        </section>
      </main>

      <footer className="sk-footer">
        <div className="sk-footer-left">
          © 2026 — <strong>Smart Kitchen</strong> v1.0
        </div>

        <div className="sk-footer-center">
          Cook smarter... Waste less...
        </div>

        <div className="sk-footer-right">
          Contact:
          <a href="mailto:marius.gascan@stud.ubbcluj.ro">
            marius.gascan@stud.ubbcluj.ro
          </a>
        </div>
      </footer>
    </div>
  );
}

function StatCard({ icon, value, label }) {
  return (
    <div className="sk-stat-card">
      <div className="sk-stat-icon">{icon}</div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function Gear({ className }) {
  return (
    <div className={className}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path
          d="M50 6
          L57 7.5 L60 20
          C63.5 21.2 66.8 22.6 69.8 24.5
          L81.5 19.5 L86.5 25.5 L80 36
          C81.5 39 82.8 42.4 83.5 46
          L96 50 L94.5 57
          L81.8 59.8
          C80.5 63.4 78.8 66.6 76.8 69.5
          L82.5 81 L76.5 86.5
          L65.5 80
          C62.5 81.5 59.2 82.8 55.8 83.5
          L51.5 96 L44.5 94.5
          L41.8 81.8
          C38.2 80.5 34.9 78.8 32 76.8
          L20.5 82.5 L14.8 76.5
          L21.2 65.5
          C19.5 62.5 18.2 59.2 17.5 55.8
          L5 51.5 L6.5 44.5
          L19.2 41.8
          C20.5 38.2 22.2 34.9 24.2 32
          L18.5 20.5 L24.5 14.8
          L35.5 21.2
          C38.5 19.5 41.8 18.2 45.2 17.5
          L50 6 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinejoin="round"
        />
        <circle
          cx="50"
          cy="50"
          r="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
        />
      </svg>
    </div>
  );
}