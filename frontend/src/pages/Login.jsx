import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();

  const validateForm = () => {
    const newErrors = {};

    if (!email.trim()) {
      newErrors.email = "Completează adresa de email.";
    }

    if (!password) {
      newErrors.password = "Completează parola.";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setGeneralError("Te rugăm să completezi emailul și parola.");
      return false;
    }

    setGeneralError("");
    return true;
  };

  const handleLogin = async () => {
    const isValid = validateForm();

    if (!isValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setGeneralError("");

    try {
      const response = await fetch("http://localhost:5000/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email.trim(),
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setGeneralError(data.error || "Autentificarea a eșuat.");
        return;
      }

      const user = data.user;

      if (rememberMe) {
        localStorage.setItem("smartKitchenUser", JSON.stringify(user));
      } else {
        sessionStorage.setItem("smartKitchenUser", JSON.stringify(user));
      }

      if (user.roleCode === "horeca_user") {
        navigate("/horeca-dashboard");
      } else {
        navigate("/household-dashboard");
      }
    } catch (error) {
      console.error("Eroare login:", error);
      setGeneralError(
        "Backend-ul nu răspunde. Verifică dacă serverul rulează pe portul 5000."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearFieldError = (fieldName) => {
    if (errors[fieldName]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[fieldName];
        return updated;
      });
    }

    if (generalError) {
      setGeneralError("");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.glowOne}></div>
      <div style={styles.glowTwo}></div>

      <div style={styles.card}>
        <div style={styles.brand}>
          <div style={styles.logo}>SK</div>
          <div>
            <div style={styles.brandName}>Smart Kitchen</div>
            <div style={styles.brandTagline}>Meal Intelligence</div>
          </div>
        </div>

        <div style={styles.centerHeader}>
          <div style={styles.secureBadge}>
            <ShieldCheck size={15} />
            Autentificare securizată
          </div>

          <h1 style={styles.title}>Autentificare</h1>
          <p style={styles.subtitle}>Intră în contul tău Smart Kitchen.</p>
        </div>

        {generalError && <div style={styles.generalError}>{generalError}</div>}

        <form style={styles.form}>
          <div>
            <label style={styles.label}>Email</label>
            <input
              style={{
                ...styles.input,
                ...(errors.email ? styles.inputError : {})
              }}
              type="email"
              placeholder="exemplu@email.com"
              autoComplete="email"
              value={email}
              disabled={isSubmitting}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
            />
            {errors.email && (
              <div style={styles.errorText}>{errors.email}</div>
            )}
          </div>

          <div>
            <label style={styles.label}>Parolă</label>

            <div
              style={{
                ...styles.passwordBox,
                ...(errors.password ? styles.inputError : {})
              }}
            >
              <input
                style={styles.passwordInput}
                type={showPassword ? "text" : "password"}
                placeholder="Introdu parola"
                autoComplete="current-password"
                value={password}
                disabled={isSubmitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
              />

              <button
                type="button"
                style={styles.eyeButton}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ascunde parola" : "Arată parola"}
                disabled={isSubmitting}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            {errors.password && (
              <div style={styles.errorText}>{errors.password}</div>
            )}
          </div>

          <div style={styles.optionsRow}>
            <label style={styles.remember}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={() => setRememberMe(!rememberMe)}
                style={styles.checkbox}
                disabled={isSubmitting}
              />
              Ține-mă minte
            </label>

            <Link to="/forgot-password" style={styles.forgotLink}>
              Ai uitat parola?
            </Link>
          </div>

          <button
            style={{
              ...styles.button,
              ...(isSubmitting ? styles.buttonDisabled : {})
            }}
            type="button"
            onClick={handleLogin}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Se verifică..." : "Autentificare"}
          </button>
        </form>

        <p style={styles.footerText}>
          Nu ai cont?{" "}
          <Link to="/register" style={styles.registerLink}>
            Creează cont
          </Link>
        </p>

        <Link to="/" style={styles.backLink}>
          ← Înapoi la Home
        </Link>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at 50% 22%, rgba(16,185,129,0.13), transparent 30%), linear-gradient(135deg, #f8fafc 0%, #effdf8 42%, #f8fafc 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
    color: "#0f172a",
    position: "relative",
    overflow: "hidden",
  },

  glowOne: {
    position: "absolute",
    width: "270px",
    height: "270px",
    borderRadius: "50%",
    background: "rgba(16,185,129,0.15)",
    filter: "blur(75px)",
    top: "18%",
    left: "42%",
  },

  glowTwo: {
    position: "absolute",
    width: "260px",
    height: "260px",
    borderRadius: "50%",
    background: "rgba(15,23,42,0.055)",
    filter: "blur(90px)",
    bottom: "14%",
    right: "38%",
  },

  card: {
    width: "430px",
    background: "rgba(255,255,255,0.92)",
    backdropFilter: "blur(18px)",
    borderRadius: "30px",
    padding: "36px",
    boxShadow: "0 28px 70px rgba(15,23,42,0.13)",
    border: "1px solid rgba(226,232,240,0.95)",
    position: "relative",
    zIndex: 2,
  },

  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "24px",
  },

  logo: {
    width: "48px",
    height: "48px",
    borderRadius: "15px",
    background: "linear-gradient(135deg, #064e3b, #10b981)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "900",
    fontSize: "18px",
    boxShadow: "0 12px 24px rgba(16,185,129,0.25)",
  },

  brandName: {
    fontSize: "18px",
    fontWeight: "900",
    letterSpacing: "0.2px",
  },

  brandTagline: {
    fontSize: "12px",
    color: "#059669",
    fontWeight: "800",
    marginTop: "2px",
  },

  centerHeader: {
    textAlign: "center",
    marginBottom: "28px",
  },

  secureBadge: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    padding: "7px 11px",
    borderRadius: "999px",
    background: "rgba(16,185,129,0.09)",
    color: "#047857",
    fontSize: "12px",
    fontWeight: "900",
    marginBottom: "18px",
  },

  title: {
    margin: 0,
    fontSize: "34px",
    fontWeight: "900",
    letterSpacing: "-0.8px",
  },

  subtitle: {
    color: "#64748b",
    marginTop: "10px",
    marginBottom: "0",
    fontSize: "15px",
  },

  generalError: {
    marginBottom: "16px",
    padding: "11px 14px",
    borderRadius: "14px",
    background: "rgba(239,68,68,0.08)",
    border: "1px solid rgba(239,68,68,0.22)",
    color: "#b91c1c",
    fontSize: "14px",
    fontWeight: "800",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  label: {
    display: "block",
    fontWeight: "800",
    marginBottom: "8px",
    fontSize: "14px",
  },

  input: {
    width: "100%",
    padding: "15px 16px",
    borderRadius: "15px",
    border: "1px solid #cbd5e1",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
    background: "rgba(255,255,255,0.95)",
  },

  inputError: {
    border: "1px solid rgba(239,68,68,0.7)",
    boxShadow: "0 0 0 3px rgba(239,68,68,0.08)",
  },

  errorText: {
    marginTop: "6px",
    color: "#b91c1c",
    fontSize: "12px",
    fontWeight: "700",
  },

  passwordBox: {
    display: "flex",
    alignItems: "center",
    borderRadius: "15px",
    border: "1px solid #cbd5e1",
    background: "rgba(255,255,255,0.95)",
    overflow: "hidden",
  },

  passwordInput: {
    flex: 1,
    padding: "15px 16px",
    border: "none",
    fontSize: "15px",
    outline: "none",
    background: "transparent",
  },

  eyeButton: {
    width: "52px",
    height: "48px",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    color: "#64748b",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  optionsRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    fontSize: "14px",
    marginTop: "-4px",
  },

  remember: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "#475569",
    cursor: "pointer",
  },

  checkbox: {
    accentColor: "#059669",
    cursor: "pointer",
  },

  forgotLink: {
    color: "#059669",
    fontWeight: "900",
    textDecoration: "none",
  },

  button: {
    marginTop: "6px",
    padding: "16px",
    borderRadius: "16px",
    border: "none",
    background: "linear-gradient(135deg, #059669, #10b981)",
    color: "white",
    fontWeight: "900",
    cursor: "pointer",
    fontSize: "16px",
    boxShadow: "0 14px 28px rgba(16,185,129,0.28)",
    transition: "all 0.2s ease",
  },

  buttonDisabled: {
    opacity: 0.7,
    cursor: "not-allowed",
  },

  footerText: {
    marginTop: "24px",
    marginBottom: "0",
    textAlign: "center",
    color: "#334155",
    fontSize: "15px",
  },

  registerLink: {
    color: "#059669",
    fontWeight: "900",
    textDecoration: "none",
  },

  backLink: {
    display: "block",
    marginTop: "14px",
    textAlign: "center",
    color: "#64748b",
    textDecoration: "none",
    fontSize: "14px",
  },
};