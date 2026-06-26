import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ChefHat,
  CalendarDays,
  ShoppingCart,
  ShieldCheck,
  Copy,
  AlertTriangle,
  Mail,
  MessageCircle,
  Boxes,
  CalendarCheck2,
  Sparkles,
  Search,
  UtensilsCrossed,
  CalendarClock,
  CheckCircle2,
  ArrowRight,
  Sun,
  Soup,
  MoonStar,
  Clock3,
} from "lucide-react";

import HouseholdSidebar from "../components/HouseholdSidebar";

export default function HouseholdDashboard({ stockItems = [] }) {
  const [inviteCode, setInviteCode] = useState("");
  const [zoomImage, setZoomImage] = useState(null);
  const [cookedMealsToday, setCookedMealsToday] = useState([]);

  const [dashboardSummary, setDashboardSummary] = useState({
    possibleRecipesCount: 0,
    expiringSoonCount: 0,
    expiredCount: 0,
    lowStockCount: 0,
    zeroStockCount: 0,
    shoppingListCount: 0,
    estimatedCost: 0,
  });

  const [todayMenu, setTodayMenu] = useState({
    breakfast: null,
    lunch: null,
    dinner: null,
  });

  const [nextEvent, setNextEvent] = useState(null);

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;
  const isAdmin = user?.roleCode === "household_admin";

  const possibleRecipesCount = dashboardSummary.possibleRecipesCount || 0;
  const expiringSoonCount = dashboardSummary.expiringSoonCount || 0;
  const expiredCount = dashboardSummary.expiredCount || 0;
  const lowStockCount = dashboardSummary.lowStockCount || 0;
  const zeroStockCount = dashboardSummary.zeroStockCount || 0;
  const shoppingListCount = dashboardSummary.shoppingListCount || 0;
  const estimatedCost = dashboardSummary.estimatedCost || 0;

  function formatTodayDate() {
    return new Date().toLocaleDateString("ro-RO", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function getIsoWeekNumber() {
    const date = new Date();
    const tempDate = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    );
    const dayNumber = tempDate.getUTCDay() || 7;

    tempDate.setUTCDate(tempDate.getUTCDate() + 4 - dayNumber);

    const yearStart = new Date(Date.UTC(tempDate.getUTCFullYear(), 0, 1));

    return Math.ceil(((tempDate - yearStart) / 86400000 + 1) / 7);
  }

  function formatRecipeTime(minutes) {
    const total = Number(minutes || 0);

    if (!total) return "-";
    if (total < 60) return `${total} min`;

    const hours = Math.floor(total / 60);
    const mins = total % 60;

    return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
  }

  function isMealCooked(item) {
    if (!item?.meal) return false;

    return cookedMealsToday.some(
      (cooked) =>
        String(cooked.recipe_id) === String(item.meal.recipe_id) &&
        String(cooked.meal_type).toUpperCase() ===
          String(item.mealType).toUpperCase()
    );
  }

  function getMealIcon(mealType) {
    if (mealType === "BREAKFAST") return <Sun size={21} strokeWidth={2.4} />;
    if (mealType === "LUNCH") return <Soup size={21} strokeWidth={2.4} />;
    return <MoonStar size={21} strokeWidth={2.4} />;
  }

  function getMealIconStyle(mealType) {
    if (mealType === "BREAKFAST") return styles.mealIconBreakfast;
    if (mealType === "LUNCH") return styles.mealIconLunch;
    return styles.mealIconDinner;
  }

  function getDaysUntilEvent(dateValue) {
    if (!dateValue) return "-";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const eventDate = new Date(dateValue);
    eventDate.setHours(0, 0, 0, 0);

    const diff = Math.ceil(
      (eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diff === 0) return "Astăzi";
    if (diff === 1) return "Mâine";
    if (diff < 0) return "Eveniment trecut";

    return `${diff} zile`;
  }

  function formatEventDate(value) {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("ro-RO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  useEffect(() => {
    async function loadDashboardSummary() {
      if (!user?.tenantId) return;

      try {
        const response = await fetch(
          `http://localhost:5000/dashboard-summary?tenantId=${user.tenantId}`
        );

        const data = await response.json();

        if (!response.ok) {
          console.error(data.error);
          return;
        }

        setDashboardSummary({
          possibleRecipesCount: data.possibleRecipesCount || 0,
          expiringSoonCount: data.expiringSoonCount || 0,
          expiredCount: data.expiredCount || 0,
          lowStockCount: data.lowStockCount || 0,
          zeroStockCount: data.zeroStockCount || 0,
          shoppingListCount: data.shoppingListCount || 0,
          estimatedCost: data.estimatedCost || 0,
        });
      } catch (error) {
        console.error("Eroare dashboard summary:", error);
      }
    }

    loadDashboardSummary();
  }, [user?.tenantId]);

  useEffect(() => {
    async function loadInviteCode() {
      if (!isAdmin || !user?.tenantId) return;

      try {
        const response = await fetch(
          `http://localhost:5000/tenant-invite-code/${user.tenantId}`
        );

        const data = await response.json();

        if (!response.ok) {
          console.error(data.error);
          return;
        }

        setInviteCode(data.invitationCode || "");
      } catch (error) {
        console.error("Eroare încărcare cod invitație:", error);
      }
    }

    loadInviteCode();
  }, [isAdmin, user?.tenantId]);

  useEffect(() => {
    async function loadTodayMenu() {
      try {
        if (!user?.tenantId) return;

        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, "0");
        const dd = String(today.getDate()).padStart(2, "0");
        const todayText = `${yyyy}-${mm}-${dd}`;

        const response = await fetch(
          `http://localhost:5000/meal-plans/window/${user.tenantId}?startDate=${todayText}&endDate=${todayText}`
        );

        const data = await response.json();

        if (!response.ok) {
          console.error(data.error);
          return;
        }

        const menu = {
          breakfast: null,
          lunch: null,
          dinner: null,
        };

        if (Array.isArray(data.meals)) {
          data.meals.forEach((meal) => {
            const type = String(meal.meal_type || "").toUpperCase();

            if (type === "BREAKFAST") menu.breakfast = meal;
            if (type === "LUNCH") menu.lunch = meal;
            if (type === "DINNER") menu.dinner = meal;
          });
        }

        setTodayMenu(menu);
      } catch (error) {
        console.error("Eroare încărcare meniu zi:", error);
      }
    }

    loadTodayMenu();
  }, [user?.tenantId]);

  useEffect(() => {
    async function loadCookedMealsToday() {
      try {
        if (!user?.tenantId) return;

        const response = await fetch(
          `http://localhost:5000/cooked-meals/today/${user.tenantId}`
        );

        const data = await response.json();

        if (!response.ok) {
          console.error(data.error);
          return;
        }

        setCookedMealsToday(data.items || []);
      } catch (error) {
        console.error("Eroare cooked meals:", error);
      }
    }

    loadCookedMealsToday();
  }, [user?.tenantId]);

  useEffect(() => {
    async function loadNextEvent() {
      if (!user?.tenantId) return;

      try {
        const response = await fetch(
          `http://localhost:5000/events/${user.tenantId}`
        );

        const data = await response.json();

        if (!response.ok) {
          console.error(data.error || "Nu s-au putut încărca evenimentele.");
          return;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const upcomingEvents = Array.isArray(data)
          ? data
              .filter((event) => {
                if (!event.event_date) return false;

                const eventDate = new Date(event.event_date);
                eventDate.setHours(0, 0, 0, 0);

                return eventDate >= today;
              })
              .sort(
                (a, b) =>
                  new Date(a.event_date).getTime() -
                  new Date(b.event_date).getTime()
              )
          : [];

        setNextEvent(upcomingEvents[0] || null);
      } catch (error) {
        console.error("Eroare încărcare următorul eveniment:", error);
      }
    }

    loadNextEvent();
  }, [user?.tenantId]);

  function buildInviteMessage() {
    return `Salut!

Te invit să te alături grupului meu Smart Kitchen: ${user?.tenantName || ""}

Cod invitație:
${inviteCode}

În aplicație:
1. Apasă „Creează cont”
2. Alege „Mă alătur unei familii existente”
3. Introdu codul de mai sus

Ne vedem în Smart Kitchen 🍽️`;
  }

  function copyInviteMessage() {
    if (!inviteCode) return;

    navigator.clipboard.writeText(buildInviteMessage());
    alert("Invitația a fost copiată.");
  }

  function shareWhatsApp() {
    if (!inviteCode) return;

    const message = encodeURIComponent(buildInviteMessage());
    window.open(`https://wa.me/?text=${message}`, "_blank");
  }

  function shareEmail() {
    if (!inviteCode) return;

    const subject = encodeURIComponent(
      `Invitație Smart Kitchen - ${user?.tenantName || "Grup"}`
    );

    const body = encodeURIComponent(buildInviteMessage());
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }

  return (
    <div style={styles.page}>
      <HouseholdSidebar activePage="home" />

      <main style={styles.main}>
        <section style={styles.header}>
          <div style={styles.headerRow}>
            <div style={styles.headerTitle}>
              Bun venit în{" "}
              <span style={styles.brandHighlight}>Smart Kitchen</span>,{" "}
              {user?.fullName || "utilizator"} 👋
            </div>

            {isAdmin && (
              <div style={styles.rolePillCompact}>
                <ShieldCheck size={12} />
                Administrator familie
              </div>
            )}
          </div>

          <div style={styles.headerRow}>
            <div style={styles.headerContext}>
              <span style={styles.groupLabel}>Grup: </span>

              <strong style={styles.groupName}>
                {user?.tenantName || "Smart Kitchen"}
              </strong>

              <span style={styles.dotSeparator}>·</span>

              <span style={styles.groupDescriptionInline}>
                Gestionezi datele în același spațiu comun cu membrii familiei.
              </span>
            </div>

            {isAdmin && (
              <div style={styles.inviteActionsLine}>
                <span style={styles.inviteText}>Trimite cod invitație:</span>

                <span style={styles.inviteCodePill}>
                  {inviteCode || "Se încarcă..."}
                </span>

                <span style={styles.inviteArrowCircle}>
                  <ArrowRight size={17} strokeWidth={3.2} />
                </span>

                <button
                  style={{
                    ...styles.shareButtonWhatsapp,
                    ...(!inviteCode ? styles.shareButtonDisabled : {}),
                  }}
                  onClick={shareWhatsApp}
                  disabled={!inviteCode}
                >
                  <MessageCircle size={13} />
                  WhatsApp
                </button>

                <button
                  style={{
                    ...styles.shareButtonEmail,
                    ...(!inviteCode ? styles.shareButtonDisabled : {}),
                  }}
                  onClick={shareEmail}
                  disabled={!inviteCode}
                >
                  <Mail size={13} />
                  Email
                </button>

                <button
                  style={{
                    ...styles.shareButtonCopy,
                    ...(!inviteCode ? styles.shareButtonDisabled : {}),
                  }}
                  onClick={copyInviteMessage}
                  disabled={!inviteCode}
                >
                  <Copy size={13} />
                  Copiază
                </button>
              </div>
            )}
          </div>
        </section>

        <div style={styles.scrollContent}>
          <section style={styles.heroCard}>
            <div style={styles.heroEyebrow}>
              <Sparkles size={17} />
              <span>Astăzi în bucătăria ta</span>
              <Sparkles size={17} />
            </div>

            <h2 style={styles.heroTitle}>
              Poți găti{" "}
              <span style={styles.heroNumber}>{possibleRecipesCount}</span>{" "}
              rețete cu ingredientele disponibile
            </h2>

            <p style={styles.heroText}>
              Smart Kitchen îți arată rapid ce poți găti, ce expiră și ce
              trebuie cumpărat.
            </p>

            <div style={styles.heroStats}>
              <div style={styles.heroMiniStat}>
                <div style={styles.heroMiniTop}>
                  <span style={styles.heroMiniNumber}>{expiringSoonCount}</span>{" "}
                  ingrediente
                </div>
                <div style={styles.heroMiniBottom}>expiră curând</div>
              </div>

              <div style={styles.heroMiniStat}>
                <div style={styles.heroMiniTop}>
                  <span style={styles.heroMiniNumber}>{shoppingListCount}</span>{" "}
                  produse
                </div>
                <div style={styles.heroMiniBottom}>
                  în lista de cumpărături
                </div>
              </div>

              <div style={styles.heroMiniStat}>
                <div style={styles.heroMiniTop}>
                  <span style={styles.heroMiniNumber}>{estimatedCost}</span>{" "}
                  lei
                </div>
                <div style={styles.heroMiniBottom}>
                  cost estimat cumpărături
                </div>
              </div>
            </div>
          </section>

          <section style={styles.quickGrid}>
            <Link to="/cook" style={styles.quickCard}>
              <div style={styles.quickCardHeader}>
                <div style={styles.quickIconGreen}>
                  <ChefHat size={24} />
                </div>

                <h3>Ce pot găti?</h3>
              </div>

              <p>Vezi rețetele potrivite cu ingredientele disponibile.</p>
            </Link>

            <Link to="/recipes" style={styles.quickCard}>
              <div style={styles.quickCardHeader}>
                <div style={styles.quickIconBlue}>
                  <BookOpen size={24} />
                </div>

                <h3>Rețete</h3>
              </div>

              <p>Consultă, caută și administrează rețetele familiei.</p>
            </Link>

            <Link to="/meal-plan" style={styles.quickCard}>
              <div style={styles.quickCardHeader}>
                <div style={styles.quickIconOrange}>
                  <CalendarDays size={24} />
                </div>

                <h3>Plan de mese</h3>
              </div>

              <p>Organizează mesele pentru azi și zilele următoare.</p>
            </Link>

            <Link to="/shopping-list" style={styles.quickCard}>
              <div style={styles.quickCardHeader}>
                <div style={styles.quickIconTeal}>
                  <ShoppingCart size={24} />
                </div>

                <h3>Lista de cumpărături</h3>
              </div>

              <p>Vezi ce produse lipsesc și ce trebuie cumpărat.</p>
            </Link>
          </section>

          <section style={styles.dashboardGrid}>
            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <div>
                  <h2>Necesită atenție</h2>
                  <p>Produse și situații importante pentru ziua de azi.</p>
                </div>

                <AlertTriangle size={22} color="#f97316" />
              </div>

              <div style={styles.attentionList}>
                <div style={styles.attentionRowRed}>
                  <div style={styles.attentionText}>
                    <strong>Ingrediente expirate</strong>
                    <span>Trebuie verificate și scăzute din stoc.</span>
                  </div>
                  <b>{expiredCount}</b>
                </div>

                <div style={styles.attentionRowOrange}>
                  <div style={styles.attentionText}>
                    <strong>Expiră în curând</strong>
                    <span>Pot fi folosite în rețete ca să eviți risipa.</span>
                  </div>
                  <b>{expiringSoonCount}</b>
                </div>

                <div style={styles.attentionRowAmber}>
                  <div style={styles.attentionText}>
                    <strong>Stoc redus</strong>
                    <span>Produse care ar trebui urmărite sau completate.</span>
                  </div>
                  <b>{lowStockCount}</b>
                </div>

                <div style={styles.attentionRowBlue}>
                  <div style={styles.attentionText}>
                    <strong>Stoc zero</strong>
                    <span>Ingrediente inexistente, dar utile în rețete.</span>
                  </div>
                  <b>{zeroStockCount}</b>
                </div>
              </div>
            </div>

            <div id="today-menu" style={styles.menuPanel}>
              <div style={styles.menuTopAccent}></div>

              <div style={styles.menuPanelHeader}>
                <div style={styles.menuTitleArea}>
                  <div style={styles.menuTitleLine}>
                    <div style={styles.menuHeaderIcon}>
                      <UtensilsCrossed size={25} strokeWidth={2.4} />
                    </div>

                    <div>
                      <h2 style={styles.menuTitle}>Meniul zilei</h2>
                      <p style={styles.menuSubtitle}>
                        Planificat inteligent pentru astăzi
                      </p>
                    </div>
                  </div>

                  <p style={styles.menuDateLine}>
                    <CalendarDays size={17} />
                    <span>Planul pentru mesele de azi:</span>
                    <strong>{formatTodayDate()}</strong>
                    <span style={styles.todaySeparator}>·</span>
                    <strong>Săptămâna {getIsoWeekNumber()}</strong>
                  </p>
                </div>

                <div style={styles.menuDecorIcon}>
                  <UtensilsCrossed size={42} strokeWidth={1.8} />
                </div>
              </div>

              <div style={styles.menuTodayTable}>
                {[
                  {
                    label: "Mic dejun",
                    mealType: "BREAKFAST",
                    meal: todayMenu.breakfast,
                  },
                  {
                    label: "Prânz",
                    mealType: "LUNCH",
                    meal: todayMenu.lunch,
                  },
                  {
                    label: "Cină",
                    mealType: "DINNER",
                    meal: todayMenu.dinner,
                  },
                ].map((item) => (
                  <div style={styles.todayMealRow} key={item.label}>
                    <div
                      style={{
                        ...styles.mealIconBox,
                        ...getMealIconStyle(item.mealType),
                      }}
                    >
                      {getMealIcon(item.mealType)}
                    </div>

                    <div style={styles.todayMealType}>{item.label}</div>

                    <div style={styles.todayMealRecipe}>
                      {item.meal?.title || "Neplanificat"}
                    </div>

                    {item.meal ? (
                      isMealCooked(item) ? (
                        <span style={styles.cookedBadge}>✓ Gătită</span>
                      ) : (
                        <Link
                          to={`/cooking-mode?id=${item.meal.recipe_id}&mealType=${item.mealType}`}
                          style={styles.cookNowMiniButton}
                        >
                          <ChefHat size={14} />
                          Gătește acum
                        </Link>
                      )
                    ) : (
                      <span style={styles.noCookButton}>-</span>
                    )}

                    <div style={styles.todayMealTime}>
                      <Clock3 size={15} />
                      {item.meal
                        ? formatRecipeTime(item.meal.total_time_minutes)
                        : "-"}
                    </div>

                    <div style={styles.todayMealImageBox}>
                      {item.meal?.image_url ? (
                        <img
                          src={`http://localhost:5000/${item.meal.image_url}`}
                          alt={item.meal.title}
                          style={styles.todayMealImage}
                          onClick={() =>
                            setZoomImage(
                              `http://localhost:5000/${item.meal.image_url}`
                            )
                          }
                          title="Click pentru mărire"
                        />
                      ) : (
                        <span style={styles.todayMealNoImage}>Fără poză</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div style={styles.menuFooterRow}>
                <Link to="/meal-plan" style={styles.panelButtonLarge}>
                  <CalendarDays size={18} />
                  Vezi planul de mese
                  <ArrowRight size={18} />
                </Link>

                <div style={styles.menuHintBox}>
                  Mese echilibrate, adaptate stocului și preferințelor tale.
                </div>
              </div>
            </div>

            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <div>
                  <h2>Ingrediente</h2>
                  <p>Imagine rapidă asupra stocului din gospodărie.</p>
                </div>

                <Boxes size={22} color="#0f766e" />
              </div>

              <div style={styles.ingredientStats}>
                <div style={styles.smallStat}>
                  <strong>{stockItems.length || 0}</strong>
                  <span>ingrediente în stoc</span>
                </div>

                <div style={styles.smallStat}>
                  <strong>{expiredCount}</strong>
                  <span>expirate</span>
                </div>

                <div style={styles.smallStat}>
                  <strong>{expiringSoonCount}</strong>
                  <span>aproape de expirare</span>
                </div>
              </div>

              <a href="#!" style={styles.panelButton}>
                <Search size={17} />
                Caută un ingredient
              </a>
            </div>

            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <div>
                  <h2>Următorul eveniment</h2>
                  <p>Pregătire rapidă pentru mese cu invitați.</p>
                </div>

                <CalendarClock size={22} color="#7c3aed" />
              </div>

              <div style={styles.eventBox}>
                <CheckCircle2 size={22} />

                <div style={styles.eventText}>
                  {nextEvent ? (
                    <>
                      <strong>{nextEvent.name}</strong>

                      <span>
                        {Number(nextEvent.guest_count || 0)} invitați ·{" "}
                        {getDaysUntilEvent(nextEvent.event_date)}
                      </span>

                      <span style={styles.eventDateText}>
                        Data evenimentului: {formatEventDate(nextEvent.event_date)}
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>Niciun eveniment planificat</strong>
                      <span>
                        Poți crea un eveniment pentru a calcula porții și necesar.
                      </span>
                    </>
                  )}
                </div>
              </div>

              <Link
                to={nextEvent ? `/events/${nextEvent.id}` : "/events"}
                style={styles.panelButton}
              >
                <CalendarCheck2 size={17} />
                {nextEvent ? "Vezi detalii eveniment" : "Planifică eveniment"}
              </Link>
            </div>
          </section>
        </div>

        <footer style={styles.footer}>
          <span>Smart Kitchen</span>
          <span>Meal Intelligence pentru gospodăria ta</span>
        </footer>

        {zoomImage && (
          <div
            style={styles.imageZoomOverlay}
            onClick={() => setZoomImage(null)}
          >
            <img src={zoomImage} alt="Zoom" style={styles.zoomedImage} />
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  page: {
    height: "100vh",
    display: "flex",
    background: "#f8fafc",
    color: "#0f172a",
    fontFamily: "Arial, sans-serif",
    overflow: "hidden",
  },

  main: {
    flex: 1,
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },

  header: {
    flexShrink: 0,
    background: "#f8fafc",
    borderBottom: "1px solid rgba(226,232,240,0.65)",
    boxShadow: "0 3px 16px rgba(132,204,22,0.12)",
    padding: "10px 30px 9px",
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },

  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "18px",
  },

  headerTitle: {
    fontSize: "23px",
    fontWeight: "850",
    letterSpacing: "-0.5px",
    color: "#0f172a",
    whiteSpace: "nowrap",
  },

  brandHighlight: {
    display: "inline-block",
    background:
      "linear-gradient(180deg, #d9f99d 0%, #84cc16 42%, #65a30d 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    fontWeight: "900",
    letterSpacing: "-0.5px",
    textShadow: "0 0 10px rgba(132,204,22,0.22)",
  },

  headerContext: {
    display: "flex",
    alignItems: "center",
    color: "#475569",
    fontSize: "14px",
    fontWeight: "600",
    whiteSpace: "nowrap",
  },

  groupLabel: {
    color: "#64748b",
    fontWeight: "600",
  },

  groupName: {
    color: "#0f172a",
    fontWeight: "800",
    letterSpacing: "-0.2px",
    marginLeft: "2px",
  },

  groupDescriptionInline: {
    color: "#475569",
    fontWeight: "600",
  },

  dotSeparator: {
    margin: "0 10px",
    color: "#64748b",
    fontWeight: "900",
    fontSize: "15px",
    lineHeight: 1,
  },

  rolePillCompact: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "5px 10px",
    borderRadius: "999px",
    background: "#ecfdf5",
    color: "#047857",
    fontSize: "11px",
    fontWeight: "900",
    border: "1px solid #bbf7d0",
    whiteSpace: "nowrap",
  },

  inviteActionsLine: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "7px",
    flexWrap: "nowrap",
  },

  inviteText: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#475569",
    whiteSpace: "nowrap",
  },

  inviteCodePill: {
    padding: "5px 9px",
    borderRadius: "10px",
    background: "rgba(255,255,255,0.88)",
    border: "1px solid rgba(16,185,129,0.22)",
    color: "#064e3b",
    fontSize: "12px",
    fontWeight: "900",
    letterSpacing: "0.3px",
    whiteSpace: "nowrap",
  },

  inviteArrowCircle: {
    width: "28px",
    height: "28px",
    borderRadius: "999px",
    background: "#1d4ed8",
    color: "#ffffff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    boxShadow: "0 3px 8px rgba(29,78,216,0.18)",
  },

  scrollContent: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    padding: "14px 30px 16px",
    scrollBehavior: "smooth",
    scrollbarWidth: "thin",
    scrollbarColor: "#cbd5e1 transparent",
  },

  footer: {
    height: "38px",
    flexShrink: 0,
    padding: "0 30px",
    borderTop: "1px solid rgba(226,232,240,0.8)",
    background: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: "12px",
    color: "#64748b",
    fontWeight: "700",
  },

  shareButtonWhatsapp: {
    border: "none",
    borderRadius: "999px",
    padding: "6px 10px",
    background: "#22c55e",
    color: "white",
    fontSize: "11px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    whiteSpace: "nowrap",
  },

  shareButtonEmail: {
    border: "none",
    borderRadius: "999px",
    padding: "6px 10px",
    background: "#2563eb",
    color: "white",
    fontSize: "11px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    whiteSpace: "nowrap",
  },

  shareButtonCopy: {
    border: "none",
    borderRadius: "999px",
    padding: "6px 10px",
    background: "#0f766e",
    color: "white",
    fontSize: "11px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    whiteSpace: "nowrap",
  },

  shareButtonDisabled: {
    opacity: 0.55,
    cursor: "not-allowed",
  },

  heroCard: {
    width: "100%",
    maxWidth: "920px",
    margin: "10px auto 20px",
    background:
      "linear-gradient(135deg, #0f172a 0%, #111c3d 55%, #0b132d 100%)",
    color: "white",
    borderRadius: "30px",
    padding: "28px 34px",
    textAlign: "center",
    boxShadow: "0 22px 55px rgba(15,23,42,0.22)",
  },

  heroEyebrow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    fontSize: "18px",
    fontWeight: "900",
    letterSpacing: "-0.2px",
    color: "#bbf7d0",
    marginBottom: "10px",
  },

  heroTitle: {
    margin: 0,
    fontSize: "32px",
    fontWeight: "800",
    letterSpacing: "-0.8px",
    lineHeight: 1.12,
    color: "#f8fafc",
  },

  heroNumber: {
    color: "#86efac",
    fontWeight: "900",
  },

  heroMiniNumber: {
    color: "#86efac",
    fontWeight: "900",
  },

  heroText: {
    marginTop: "10px",
    marginBottom: 0,
    fontSize: "16px",
    lineHeight: 1.5,
    color: "#cbd5e1",
  },

  heroStats: {
    display: "flex",
    justifyContent: "center",
    gap: "16px",
    flexWrap: "wrap",
    marginTop: "18px",
  },

  heroMiniStat: {
    width: "205px",
    minHeight: "72px",
    background: "rgba(255,255,255,0.11)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "18px",
    padding: "12px 18px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    textAlign: "center",
  },

  heroMiniTop: {
    fontSize: "16px",
    fontWeight: "800",
    color: "#ffffff",
    lineHeight: 1.2,
    whiteSpace: "nowrap",
  },

  heroMiniBottom: {
    marginTop: "4px",
    fontSize: "14px",
    fontWeight: "600",
    color: "#e2e8f0",
    lineHeight: 1.2,
    whiteSpace: "nowrap",
  },

  quickGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: "14px",
    marginBottom: "14px",
    maxWidth: "1450px",
    marginLeft: "auto",
    marginRight: "auto",
  },

  quickCard: {
    minHeight: "104px",
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "22px",
    padding: "16px 18px",
    textDecoration: "none",
    color: "#0f172a",
    boxShadow: "0 14px 34px rgba(15,23,42,0.05)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: "12px",
  },

  quickCardHeader: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  quickIconGreen: {
    width: "40px",
    height: "40px",
    borderRadius: "14px",
    background: "#ecfdf5",
    color: "#059669",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  quickIconBlue: {
    width: "40px",
    height: "40px",
    borderRadius: "14px",
    background: "#eff6ff",
    color: "#2563eb",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  quickIconOrange: {
    width: "40px",
    height: "40px",
    borderRadius: "14px",
    background: "#fff7ed",
    color: "#ea580c",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  quickIconTeal: {
    width: "40px",
    height: "40px",
    borderRadius: "14px",
    background: "#f0fdfa",
    color: "#0f766e",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  dashboardGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
    alignItems: "start",
  },

  panel: {
    background: "white",
    borderRadius: "24px",
    padding: "18px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 14px 34px rgba(15,23,42,0.05)",
  },

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "14px",
    marginBottom: "14px",
  },

  attentionList: {
    display: "grid",
    gap: "10px",
  },

  attentionText: {
    display: "flex",
    flexDirection: "column",
    gap: "3px",
  },

  attentionRowRed: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "13px 14px",
    borderRadius: "16px",
    background: "#fff7f7",
    border: "1px solid #fecaca",
    color: "#dc2626",
  },

  attentionRowOrange: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "13px 14px",
    borderRadius: "16px",
    background: "#fff7ed",
    border: "1px solid #fed7aa",
    color: "#ea580c",
  },

  attentionRowAmber: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "13px 14px",
    borderRadius: "16px",
    background: "#fffbeb",
    border: "1px solid #fde68a",
    color: "#b45309",
  },

  attentionRowBlue: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    padding: "13px 14px",
    borderRadius: "16px",
    background: "#eff6ff",
    border: "1px solid #bfdbfe",
    color: "#2563eb",
  },

  ingredientStats: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "10px",
    marginBottom: "14px",
  },

  smallStat: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },

  eventBox: {
    display: "flex",
    gap: "12px",
    padding: "14px",
    borderRadius: "16px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    marginBottom: "14px",
    color: "#475569",
  },

  eventText: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },

  eventDateText: {
    color: "#047857",
    fontSize: "13px",
    fontWeight: "900",
  },

  panelButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 14px",
    borderRadius: "999px",
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#047857",
    textDecoration: "none",
    fontSize: "13px",
    fontWeight: "900",
  },

  menuPanel: {
    position: "relative",
    overflow: "hidden",
    background: "linear-gradient(180deg, #ffffff 0%, #fbfefc 100%)",
    borderRadius: "26px",
    padding: "18px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 16px 38px rgba(15,23,42,0.06)",
  },

  menuTopAccent: {
    height: "4px",
    width: "100%",
    borderRadius: "999px",
    marginBottom: "16px",
    background:
      "linear-gradient(90deg, #10b981 0%, #34d399 45%, #6ee7b7 100%)",
    boxShadow: "0 3px 10px rgba(16,185,129,0.18)",
  },

  menuPanelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "16px",
    marginBottom: "18px",
  },

  menuTitleArea: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  menuTitleLine: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  menuHeaderIcon: {
    width: "46px",
    height: "46px",
    borderRadius: "16px",
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#059669",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 8px 18px rgba(5,150,105,0.10)",
    flexShrink: 0,
  },

  menuTitle: {
    margin: 0,
    fontSize: "25px",
    fontWeight: "900",
    color: "#0f172a",
    letterSpacing: "-0.5px",
  },

  menuSubtitle: {
    margin: "4px 0 0",
    color: "#64748b",
    fontSize: "13px",
    fontWeight: "700",
  },

  menuDateLine: {
    margin: 0,
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "#334155",
    fontSize: "14px",
    fontWeight: "700",
    flexWrap: "wrap",
  },

  menuDecorIcon: {
    color: "#059669",
    opacity: 0.88,
    padding: "8px",
    borderRadius: "18px",
    background: "rgba(236,253,245,0.75)",
    border: "1px solid rgba(187,247,208,0.75)",
    flexShrink: 0,
  },

  menuTodayTable: {
    display: "grid",
    gap: "10px",
    marginBottom: "14px",
  },

  todayMealRow: {
    display: "grid",
    gridTemplateColumns: "52px 94px 1fr 132px 96px 76px",
    alignItems: "center",
    gap: "12px",
    padding: "11px 12px",
    borderRadius: "18px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    boxShadow: "0 8px 20px rgba(15,23,42,0.025)",
  },

  mealIconBox: {
    width: "42px",
    height: "42px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  mealIconBreakfast: {
    background: "#ecfdf5",
    color: "#059669",
  },

  mealIconLunch: {
    background: "#fff7ed",
    color: "#d97706",
  },

  mealIconDinner: {
    background: "#f5f3ff",
    color: "#7c3aed",
  },

  todayMealType: {
    fontSize: "14px",
    fontWeight: "900",
    color: "#0f766e",
  },

  todayMealRecipe: {
    fontSize: "14px",
    fontWeight: "900",
    color: "#0f172a",
  },

  todayMealTime: {
    fontSize: "13px",
    fontWeight: "900",
    color: "#475569",
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "999px",
    padding: "7px 10px",
    textAlign: "center",
    justifySelf: "center",
    whiteSpace: "nowrap",
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
  },

  todayMealImageBox: {
    width: "64px",
    height: "48px",
    borderRadius: "13px",
    overflow: "hidden",
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    justifySelf: "end",
  },

  todayMealImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    cursor: "zoom-in",
  },

  todayMealNoImage: {
    fontSize: "10px",
    fontWeight: "800",
    color: "#047857",
  },

  todaySeparator: {
    margin: "0 3px",
    color: "#94a3b8",
    fontWeight: "900",
  },

  cookNowMiniButton: {
    justifySelf: "center",
    textDecoration: "none",
    background: "linear-gradient(135deg, #10b981, #059669)",
    color: "white",
    borderRadius: "999px",
    padding: "8px 13px",
    fontSize: "12px",
    fontWeight: "900",
    boxShadow: "0 10px 18px rgba(5,150,105,0.20)",
    whiteSpace: "nowrap",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  },

  cookedBadge: {
    justifySelf: "center",
    background: "#dcfce7",
    color: "#166534",
    border: "1px solid #86efac",
    borderRadius: "999px",
    padding: "8px 12px",
    fontSize: "12px",
    fontWeight: "900",
    whiteSpace: "nowrap",
  },

  noCookButton: {
    justifySelf: "center",
    color: "#94a3b8",
    fontWeight: "900",
  },

  menuFooterRow: {
    display: "grid",
    gridTemplateColumns: "auto 1fr",
    gap: "12px",
    alignItems: "center",
    marginTop: "4px",
  },

  panelButtonLarge: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "11px 16px",
    borderRadius: "999px",
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#047857",
    textDecoration: "none",
    fontSize: "13px",
    fontWeight: "900",
    whiteSpace: "nowrap",
  },

  menuHintBox: {
    borderRadius: "16px",
    background: "#f0fdfa",
    border: "1px solid #ccfbf1",
    color: "#475569",
    fontSize: "13px",
    fontWeight: "700",
    padding: "11px 14px",
  },

  imageZoomOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.78)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
    cursor: "zoom-out",
    padding: "24px",
  },

  zoomedImage: {
    maxWidth: "85vw",
    maxHeight: "85vh",
    borderRadius: "26px",
    objectFit: "contain",
    boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
    background: "white",
  },
};