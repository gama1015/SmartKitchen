import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Users,
  PlusCircle,
} from "lucide-react";

export default function Register() {
  const [startMode, setStartMode] = useState("create");
  const [userType, setUserType] = useState("casnic");

  const [tenantName, setTenantName] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const navigate = useNavigate();

  const isJoinMode = startMode === "join";

  const tenantLabel =
    userType === "casnic"
      ? "Nume gospodărie / familie"
      : "Nume locație / business";

  const tenantPlaceholder =
    userType === "casnic"
      ? "ex: Familia Gascan"
      : "ex: Restaurant Bella Italia";

  function clearFieldError(fieldName) {
    if (errors[fieldName]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[fieldName];
        return updated;
      });
    }

    if (generalError) setGeneralError("");
    if (successMessage) setSuccessMessage("");
  }

  function validateForm() {
    const newErrors = {};

    if (isJoinMode) {
      if (!inviteCode.trim()) {
        newErrors.inviteCode =
          "Completează codul de invitație primit de la administratorul familiei.";
      }
    } else {
      if (!tenantName.trim()) {
        newErrors.tenantName =
          userType === "casnic"
            ? "Completează numele gospodăriei / familiei."
            : "Completează numele locației / businessului.";
      }
    }

    if (!fullName.trim()) {
      newErrors.fullName = "Completează numele utilizatorului.";
    }

    if (!email.trim()) {
      newErrors.email = "Completează adresa de email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Adresa de email nu este validă.";
    }

    const passwordRule = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!password) {
      newErrors.password = "Completează parola.";
    } else if (!passwordRule.test(password)) {
      newErrors.password =
        "Parola trebuie să aibă minimum 8 caractere, o literă, o cifră și un caracter special.";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Confirmă parola.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Parolele nu coincid.";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setGeneralError(
        "Te rugăm să completezi corect toate câmpurile obligatorii."
      );
      setSuccessMessage("");
      return false;
    }

    setGeneralError("");
    return true;
  }

  async function handleCreateAccount() {
    const isValid = validateForm();

    if (!isValid || isSubmitting) return;

    setIsSubmitting(true);
    setGeneralError("");
    setSuccessMessage("");

    try {
      const endpoint = isJoinMode
        ? "http://localhost:5000/join-family"
        : "http://localhost:5000/register";

      const payload = isJoinMode
        ? {
            inviteCode: inviteCode.trim(),
            fullName: fullName.trim(),
            email: email.trim(),
            password,
          }
        : {
            userType,
            tenantName: tenantName.trim(),
            fullName: fullName.trim(),
            email: email.trim(),
            password,
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setGeneralError(data.error || "Nu s-a putut crea contul.");
        return;
      }

      setSuccessMessage(
        isJoinMode
          ? "Contul a fost creat și ai fost adăugat în familie. Te redirecționăm către Login."
          : "Contul a fost creat cu succes. Te redirecționăm către Login."
      );

      setTimeout(() => {
        navigate("/login");
      }, 1200);
    } catch (error) {
      console.error("Eroare la register:", error);
      setGeneralError(
        "Backend-ul nu răspunde. Verifică dacă serverul rulează pe portul 5000."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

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
            <ShieldCheck size={14} />
            Cont securizat
          </div>

          <h1 style={styles.title}>Creează cont</h1>
          <p style={styles.subtitle}>
            Alege cum dorești să începi și organizează-ți bucătăria inteligent.
          </p>
        </div>

        <div style={styles.typeSection}>
          <p style={styles.typeTitle}>Cum dorești să începi?</p>

          <div style={styles.startGrid}>
            <button
              type="button"
              style={{
                ...styles.startCard,
                ...(startMode === "create" ? styles.typeCardActive : {}),
              }}
              onClick={() => {
                setStartMode("create");
                setInviteCode("");
                clearFieldError("inviteCode");
              }}
              disabled={isSubmitting}
            >
              <PlusCircle size={23} />
              <div>
                <div style={styles.typeName}>
                  Creez o familie / locație nouă
                </div>
                <div style={styles.typeDescription}>
                  Se creează un spațiu Smart Kitchen nou, iar tu devii
                  administrator.
                </div>
              </div>
            </button>

            <button
              type="button"
              style={{
                ...styles.startCard,
                ...(startMode === "join" ? styles.typeCardActive : {}),
              }}
              onClick={() => {
                setStartMode("join");
                setUserType("casnic");
                setTenantName("");
                clearFieldError("tenantName");
              }}
              disabled={isSubmitting}
            >
              <Users size={23} />
              <div>
                <div style={styles.typeName}>
                  Mă alătur unei familii existente
                </div>
                <div style={styles.typeDescription}>
                  Folosești codul primit de la administratorul familiei.
                </div>
              </div>
            </button>
          </div>
        </div>

        {!isJoinMode && (
          <div style={styles.typeSection}>
            <p style={styles.typeTitle}>Alege modul de utilizare</p>

            <div style={styles.typeGrid}>
              <button
                type="button"
                style={{
                  ...styles.typeCard,
                  ...(userType === "casnic" ? styles.typeCardActive : {}),
                }}
                onClick={() => {
                  setUserType("casnic");
                  setTenantName("");
                  clearFieldError("tenantName");
                }}
                disabled={isSubmitting}
              >
                <div style={styles.emojiIcon}>🏠</div>

                <div>
                  <div style={styles.typeName}>Utilizator casnic</div>
                  <div style={styles.typeDescription}>
                    Pentru familii și persoane care vor să gătească mai
                    organizat, să reducă risipa și să controleze bugetul
                    alimentar.
                  </div>
                </div>
              </button>

              <button
                type="button"
                style={{
                  ...styles.typeCard,
                  ...(userType === "horeca" ? styles.typeCardActive : {}),
                }}
                onClick={() => {
                  setUserType("horeca");
                  setTenantName("");
                  clearFieldError("tenantName");
                }}
                disabled={isSubmitting}
              >
                <div style={styles.emojiIcon}>🏨</div>

                <div>
                  <div style={styles.typeName}>HoReCa</div>
                  <div style={styles.typeDescription}>
                    Pentru restaurante, pensiuni, catering și bucătării
                    profesionale care gestionează rețete, stocuri, costuri și
                    aprovizionare.
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {generalError && <div style={styles.generalError}>{generalError}</div>}
        {successMessage && <div style={styles.successBox}>{successMessage}</div>}

        <form style={styles.form}>
          <div style={styles.formGrid}>
            {isJoinMode ? (
              <div>
                <label style={styles.label}>Cod invitație familie</label>
                <input
                  style={{
                    ...styles.input,
                    ...(errors.inviteCode ? styles.inputError : {}),
                  }}
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value.toUpperCase());
                    clearFieldError("inviteCode");
                  }}
                  placeholder="ex: FAMILY-9A92B5"
                  autoComplete="off"
                  disabled={isSubmitting}
                />
                {errors.inviteCode && (
                  <div style={styles.errorText}>{errors.inviteCode}</div>
                )}
              </div>
            ) : (
              <div>
                <label style={styles.label}>{tenantLabel}</label>
                <input
                  style={{
                    ...styles.input,
                    ...(errors.tenantName ? styles.inputError : {}),
                  }}
                  value={tenantName}
                  onChange={(e) => {
                    setTenantName(e.target.value);
                    clearFieldError("tenantName");
                  }}
                  placeholder={tenantPlaceholder}
                  autoComplete="organization"
                  disabled={isSubmitting}
                />
                {errors.tenantName && (
                  <div style={styles.errorText}>{errors.tenantName}</div>
                )}
              </div>
            )}

            <div>
              <label style={styles.label}>Nume utilizator</label>
              <input
                style={{
                  ...styles.input,
                  ...(errors.fullName ? styles.inputError : {}),
                }}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError("fullName");
                }}
                placeholder="Nume complet"
                autoComplete="name"
                disabled={isSubmitting}
              />
              {errors.fullName && (
                <div style={styles.errorText}>{errors.fullName}</div>
              )}
            </div>
          </div>

          <div style={styles.formGrid}>
            <div>
              <label style={styles.label}>Email</label>
              <input
                style={{
                  ...styles.input,
                  ...(errors.email ? styles.inputError : {}),
                }}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
                type="email"
                placeholder="exemplu@email.com"
                autoComplete="email"
                disabled={isSubmitting}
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
                  ...(errors.password ? styles.inputError : {}),
                }}
              >
                <input
                  style={styles.passwordInput}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  type={showPassword ? "text" : "password"}
                  placeholder="Creează o parolă puternică"
                  autoComplete="new-password"
                  disabled={isSubmitting}
                />

                <button
                  type="button"
                  style={styles.eyeButton}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ascunde parola" : "Arată parola"}
                  disabled={isSubmitting}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <div style={styles.errorText}>{errors.password}</div>
              )}
            </div>
          </div>

          <div style={styles.formGrid}>
            <div style={styles.infoBox}>
              <strong>{isJoinMode ? "Cum funcționează?" : "Ce se creează?"}</strong>
              <span>
                {isJoinMode
                  ? "Vei fi adăugat în familia existentă pe baza codului de invitație."
                  : `Se creează automat un spațiu Smart Kitchen pentru ${
                      userType === "casnic" ? "gospodăria ta" : "locația ta"
                    }.`}
              </span>
            </div>

            <div>
              <label style={styles.label}>Confirmă parola</label>

              <div
                style={{
                  ...styles.passwordBox,
                  ...(errors.confirmPassword ? styles.inputError : {}),
                }}
              >
                <input
                  style={styles.passwordInput}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError("confirmPassword");
                  }}
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Reintrodu parola"
                  autoComplete="new-password"
                  disabled={isSubmitting}
                />

                <button
                  type="button"
                  style={styles.eyeButton}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword ? "Ascunde parola" : "Arată parola"
                  }
                  disabled={isSubmitting}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <div style={styles.errorText}>{errors.confirmPassword}</div>
              )}
            </div>
          </div>

          <button
            type="button"
            style={{
              ...styles.button,
              ...(isSubmitting ? styles.buttonDisabled : {}),
            }}
            onClick={handleCreateAccount}
            disabled={isSubmitting}
          >
            <Sparkles size={18} />
            {isSubmitting
              ? "Se procesează..."
              : isJoinMode
              ? "Alătură-te familiei"
              : "Creează cont"}
          </button>
        </form>

        <p style={styles.footerText}>
          Ai deja cont?{" "}
          <Link to="/login" style={styles.loginLink}>
            Autentificare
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
    padding: "18px 24px",
    fontFamily: "Arial, sans-serif",
    color: "#0f172a",
    position: "relative",
    overflowY: "auto",
  },

  glowOne: {
    position: "absolute",
    width: "320px",
    height: "320px",
    borderRadius: "50%",
    background: "rgba(16,185,129,0.15)",
    filter: "blur(80px)",
    top: "16%",
    left: "40%",
  },

  glowTwo: {
    position: "absolute",
    width: "280px",
    height: "280px",
    borderRadius: "50%",
    background: "rgba(15,23,42,0.055)",
    filter: "blur(90px)",
    bottom: "12%",
    right: "34%",
  },

  card: {
    width: "860px",
    maxWidth: "calc(100vw - 48px)",
    background: "rgba(255,255,255,0.92)",
    backdropFilter: "blur(18px)",
    borderRadius: "26px",
    padding: "24px 38px",
    boxShadow: "0 28px 70px rgba(15,23,42,0.13)",
    border: "1px solid rgba(226,232,240,0.95)",
    position: "relative",
    zIndex: 2,
  },

  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "10px",
  },

  logo: {
    width: "46px",
    height: "46px",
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
    marginBottom: "15px",
  },

  secureBadge: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    padding: "6px 10px",
    borderRadius: "999px",
    background: "rgba(16,185,129,0.09)",
    color: "#047857",
    fontSize: "11px",
    fontWeight: "900",
    marginBottom: "10px",
  },

  title: {
    margin: 0,
    fontSize: "30px",
    fontWeight: "900",
    letterSpacing: "-0.8px",
  },

  subtitle: {
    color: "#64748b",
    margin: "7px auto 0",
    fontSize: "14px",
    maxWidth: "560px",
    lineHeight: "1.35",
  },

  typeSection: {
    marginBottom: "13px",
  },

  typeTitle: {
    margin: "0 0 8px",
    fontSize: "14px",
    fontWeight: "900",
    color: "#334155",
  },

  startGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
  },

  typeGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
  },

  startCard: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    padding: "13px 16px",
    minHeight: "82px",
    borderRadius: "20px",
    border: "1px solid #dbe4ee",
    background: "rgba(248,250,252,0.92)",
    cursor: "pointer",
    textAlign: "left",
    color: "#0f172a",
    transition: "all 0.2s ease",
  },

  typeCard: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    padding: "13px 16px",
    minHeight: "94px",
    borderRadius: "20px",
    border: "1px solid #dbe4ee",
    background: "rgba(248,250,252,0.92)",
    cursor: "pointer",
    textAlign: "left",
    color: "#0f172a",
    transition: "all 0.2s ease",
  },

  typeCardActive: {
    border: "1px solid rgba(16,185,129,0.9)",
    background: "rgba(16,185,129,0.1)",
    boxShadow: "0 14px 30px rgba(16,185,129,0.16)",
  },

  emojiIcon: {
    width: "48px",
    height: "48px",
    borderRadius: "16px",
    background: "rgba(16,185,129,0.10)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "26px",
    flexShrink: 0,
    lineHeight: 1,
  },

  typeName: {
    fontWeight: "900",
    fontSize: "16px",
    marginBottom: "5px",
  },

  typeDescription: {
    color: "#475569",
    fontSize: "12.5px",
    lineHeight: "1.35",
  },

  generalError: {
    marginBottom: "10px",
    padding: "10px 14px",
    borderRadius: "14px",
    background: "rgba(239,68,68,0.08)",
    border: "1px solid rgba(239,68,68,0.22)",
    color: "#b91c1c",
    fontSize: "13px",
    fontWeight: "800",
  },

  successBox: {
    marginBottom: "10px",
    padding: "10px 14px",
    borderRadius: "14px",
    background: "rgba(16,185,129,0.09)",
    border: "1px solid rgba(16,185,129,0.22)",
    color: "#047857",
    fontSize: "13px",
    fontWeight: "800",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
  },

  label: {
    display: "block",
    fontWeight: "800",
    marginBottom: "6px",
    fontSize: "13.5px",
  },

  input: {
    width: "100%",
    padding: "12px 15px",
    borderRadius: "14px",
    border: "1px solid #cbd5e1",
    fontSize: "14.5px",
    outline: "none",
    boxSizing: "border-box",
    background: "rgba(255,255,255,0.95)",
  },

  inputError: {
    border: "1px solid rgba(239,68,68,0.7)",
    boxShadow: "0 0 0 3px rgba(239,68,68,0.08)",
  },

  errorText: {
    marginTop: "5px",
    color: "#b91c1c",
    fontSize: "12px",
    fontWeight: "700",
  },

  passwordBox: {
    display: "flex",
    alignItems: "center",
    borderRadius: "14px",
    border: "1px solid #cbd5e1",
    background: "rgba(255,255,255,0.95)",
    overflow: "hidden",
  },

  passwordInput: {
    flex: 1,
    padding: "12px 15px",
    border: "none",
    fontSize: "14.5px",
    outline: "none",
    background: "transparent",
  },

  eyeButton: {
    width: "48px",
    height: "43px",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    color: "#64748b",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  infoBox: {
    minHeight: "43px",
    borderRadius: "14px",
    padding: "10px 14px",
    background: "rgba(16,185,129,0.075)",
    border: "1px solid rgba(16,185,129,0.16)",
    color: "#475569",
    fontSize: "12.5px",
    lineHeight: "1.32",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: "3px",
    boxSizing: "border-box",
  },

  button: {
    marginTop: "2px",
    padding: "13px",
    borderRadius: "15px",
    border: "none",
    background: "linear-gradient(135deg, #059669, #10b981)",
    color: "white",
    fontWeight: "900",
    cursor: "pointer",
    fontSize: "16px",
    boxShadow: "0 14px 28px rgba(16,185,129,0.28)",
    transition: "all 0.2s ease",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
  },

  buttonDisabled: {
    opacity: 0.7,
    cursor: "not-allowed",
  },

  footerText: {
    marginTop: "14px",
    marginBottom: "0",
    textAlign: "center",
    color: "#334155",
    fontSize: "14px",
  },

  loginLink: {
    color: "#059669",
    fontWeight: "900",
    textDecoration: "none",
  },

  backLink: {
    display: "block",
    marginTop: "8px",
    textAlign: "center",
    color: "#64748b",
    textDecoration: "none",
    fontSize: "13.5px",
  },
};