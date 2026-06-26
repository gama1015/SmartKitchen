import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/branding/smart-kitchen-logo.png";

import {
  Home,
  ChefHat,
  BookOpen,
  CalendarDays,
  PartyPopper,
  Package,
  ShoppingCart,
  LogOut,
  UserRound,
  Building2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function HouseholdSidebar({ activePage }) {
  const navigate = useNavigate();

  const [hoveredItem, setHoveredItem] = useState(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);

  const membersRef = useRef(null);

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  useEffect(() => {
    function handleClickOutside(event) {
      if (membersRef.current && !membersRef.current.contains(event.target)) {
        setMembersOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setMembersOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    async function loadTenantMembers() {
      if (!user?.tenantId) {
        return;
      }

      try {
        setMembersLoading(true);

        const response = await fetch(
          `http://localhost:5000/tenant-members/${user.tenantId}`
        );

        const data = await response.json();

        if (!response.ok) {
          console.error(data.error || "Nu s-au putut încărca membrii.");
          return;
        }

        const normalizedMembers = data.map((member) => ({
          id: member.id,
          fullName: member.full_name,
          email: member.email,
          roleCode: member.role_code,
          roleName: member.role_name,
          isCurrentUser: member.id === user.id,
        }));

        setMembers(normalizedMembers);
      } catch (error) {
        console.error("Eroare încărcare membri:", error);
      } finally {
        setMembersLoading(false);
      }
    }

    loadTenantMembers();
  }, [user?.tenantId, user?.id]);

  function handleLogout() {
    localStorage.removeItem("smartKitchenUser");
    sessionStorage.removeItem("smartKitchenUser");
    navigate("/login");
  }

  function getUserTypeLabel(currentUser) {
    if (currentUser?.tenantType === "HOUSEHOLD") return "Utilizator Casnic";
    if (currentUser?.tenantType === "HORECA") return "Utilizator HoReCa";

    if (
      currentUser?.roleCode === "household_admin" ||
      currentUser?.roleCode === "household_member" ||
      currentUser?.roleCode === "household_user"
    ) {
      return "Utilizator Casnic";
    }

    if (
      currentUser?.roleCode === "horeca_admin" ||
      currentUser?.roleCode === "horeca_user"
    ) {
      return "Utilizator HoReCa";
    }

    return "Utilizator";
  }

  function getMemberRoleLabel(roleCode) {
    if (roleCode === "household_admin") return "Admin";
    if (roleCode === "horeca_admin") return "Admin";
    return "";
  }

  function getMenuStyle(pageKey) {
    return {
      ...styles.menuItem,
      ...(hoveredItem === pageKey ? styles.menuItemHover : {}),
      ...(activePage === pageKey ? styles.active : {}),
    };
  }

  function getIconStyle(pageKey) {
    return {
      ...styles.menuIcon,
      ...(activePage === pageKey ? styles.menuIconActive : {}),
    };
  }

  return (
    <aside style={styles.sidebar}>
      <div style={styles.brandSection}>
        <img src={logo} alt="Smart Kitchen" style={styles.logoImage} />

        <div style={styles.brandDividerWrapper}>
          <div style={styles.brandDivider}>
            <div style={styles.brandDividerGlow}></div>
          </div>
        </div>

        <h1 style={styles.brandTitle}>Smart Kitchen</h1>
        <p style={styles.brandSubtitle}>Meal Intelligence</p>
      </div>

      {user && (
        <div style={styles.userCard} ref={membersRef}>
          <div style={styles.userAvatar}>
            {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
          </div>

          <div style={styles.userInfo}>
            <div style={styles.userLine}>
              <UserRound size={15} />
              <span>{user.fullName || "Utilizator"}</span>
            </div>

            <div style={styles.userLineMuted}>
              <Building2 size={15} />
              <span>{user.tenantName || "Smart Kitchen"}</span>

              <span style={styles.dotSeparator}>•</span>

              <button
                type="button"
                style={styles.membersToggle}
                onClick={(event) => {
                  event.stopPropagation();
                  setMembersOpen((prev) => !prev);
                }}
              >
                Membri

                <span style={styles.memberCount}>
                  {members.length}
                </span>

                {membersOpen ? (
                  <ChevronUp size={13} />
                ) : (
                  <ChevronDown size={13} />
                )}
              </button>
            </div>

            {membersOpen && (
              <div style={styles.membersPopover}>
                <div style={styles.membersPopoverTitle}>Membrii familiei</div>

                {membersLoading ? (
                  <div style={styles.memberPopoverItem}>Se încarcă...</div>
                ) : members.length === 0 ? (
                  <div style={styles.memberPopoverItem}>Nu există membri.</div>
                ) : (
                  members.map((member) => {
                    const memberRoleLabel = getMemberRoleLabel(member.roleCode);

                    return (
                      <div
                        key={member.id}
                        style={{
                          ...styles.memberPopoverItem,
                          ...(member.isCurrentUser
                            ? styles.memberCurrent
                            : {}),
                        }}
                      >
                        <span>{member.fullName}</span>

                        <div style={styles.memberBadges}>
                          {memberRoleLabel && (
                            <span style={styles.adminBadge}>
                              {memberRoleLabel}
                            </span>
                          )}

                          {member.isCurrentUser && (
                            <span style={styles.youBadge}>Tu</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            <div style={styles.roleBadge}>
              <ShieldCheck size={13} />
              {getUserTypeLabel(user)}
            </div>
          </div>
        </div>
      )}

      <nav style={styles.menu}>
        <Link
          to="/household-dashboard"
          style={getMenuStyle("home")}
          onMouseEnter={() => setHoveredItem("home")}
          onMouseLeave={() => setHoveredItem(null)}
        >
          <div style={styles.menuContent}>
            {activePage === "home" && <div style={styles.activeIndicator}></div>}
            <Home size={24} strokeWidth={2.2} style={getIconStyle("home")} />
            <span>Acasă</span>
          </div>
        </Link>

        <Link
          to="/cook"
          style={getMenuStyle("cook")}
          onMouseEnter={() => setHoveredItem("cook")}
          onMouseLeave={() => setHoveredItem(null)}
        >
          <div style={styles.menuContent}>
            {activePage === "cook" && <div style={styles.activeIndicator}></div>}
            <ChefHat size={24} strokeWidth={2.2} style={getIconStyle("cook")} />
            <span>Ce pot găti?</span>
          </div>
        </Link>

        <Link
          to="/recipes"
          style={getMenuStyle("recipes")}
          onMouseEnter={() => setHoveredItem("recipes")}
          onMouseLeave={() => setHoveredItem(null)}
        >
          <div style={styles.menuContent}>
            {activePage === "recipes" && (
              <div style={styles.activeIndicator}></div>
            )}
            <BookOpen
              size={24}
              strokeWidth={2.2}
              style={getIconStyle("recipes")}
            />
            <span>Rețete</span>
          </div>
        </Link>

        <Link
          to="/meal-plan"
          style={getMenuStyle("meal-plan")}
          onMouseEnter={() => setHoveredItem("meal-plan")}
          onMouseLeave={() => setHoveredItem(null)}
        >
          <div style={styles.menuContent}>
            {activePage === "meal-plan" && (
              <div style={styles.activeIndicator}></div>
            )}
            <CalendarDays
              size={24}
              strokeWidth={2.2}
              style={getIconStyle("meal-plan")}
            />
            <span>Plan de mese</span>
          </div>
        </Link>

     <Link
  to="/events"
  style={getMenuStyle("event")}
  onMouseEnter={() => setHoveredItem("event")}
  onMouseLeave={() => setHoveredItem(null)}
>
  <div style={styles.menuContent}>
    {activePage === "event" && (
      <div style={styles.activeIndicator}></div>
    )}

    <PartyPopper
      size={24}
      strokeWidth={2.2}
      style={getIconStyle("event")}
    />

    <span>Planifică eveniment</span>
  </div>
</Link>

        <Link
          to="/stocks"
          style={getMenuStyle("stocks")}
          onMouseEnter={() => setHoveredItem("stocks")}
          onMouseLeave={() => setHoveredItem(null)}
        >
          <div style={styles.menuContent}>
            {activePage === "stocks" && (
              <div style={styles.activeIndicator}></div>
            )}
            <Package
              size={24}
              strokeWidth={2.2}
              style={getIconStyle("stocks")}
            />
            <span>Stocuri</span>
          </div>
        </Link>

   <Link
  to="/shopping-list"
  style={getMenuStyle("shopping")}
  onMouseEnter={() => setHoveredItem("shopping")}
  onMouseLeave={() => setHoveredItem(null)}
>
  <div style={styles.menuContent}>
    {activePage === "shopping" && (
      <div style={styles.activeIndicator}></div>
    )}

    <ShoppingCart
      size={24}
      strokeWidth={2.2}
      style={getIconStyle("shopping")}
    />

    <span>Lista de cumpărături</span>
  </div>
</Link>
</nav>

      <button style={styles.logoutButton} onClick={handleLogout}>
        <div style={styles.logoutContent}>
          <LogOut size={22} strokeWidth={2.4} />
          <span>Logout</span>
        </div>
      </button>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: "320px",
    minHeight: "100vh",
    background:
      "radial-gradient(circle at top, #0f2c4d 0%, #020617 55%, #01030a 100%)",
    color: "white",
    padding: "20px 20px",
    display: "flex",
    flexDirection: "column",
    boxShadow: "inset -1px 0 0 rgba(255,255,255,0.04)",
  },

  brandSection: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    marginTop: "-30px",
    marginBottom: "18px",
  },

  logoImage: {
    width: "210px",
    height: "auto",
    objectFit: "contain",
    display: "block",
    filter: "drop-shadow(0 0 25px rgba(34,197,94,0.65))",
    opacity: 1,
    marginBottom: "-38px",
  },

  brandDividerWrapper: {
    width: "100%",
    display: "flex",
    justifyContent: "center",
    marginTop: "-8px",
    marginBottom: "12px",
  },

  brandDivider: {
    width: "175px",
    height: "2px",
    position: "relative",
    background:
      "linear-gradient(90deg, transparent, rgba(132,204,22,0.95), transparent)",
    borderRadius: "999px",
    boxShadow: "0 0 18px rgba(132,204,22,0.75)",
  },

  brandDividerGlow: {
    position: "absolute",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    background: "#d9f99d",
    boxShadow: "0 0 18px #84cc16",
  },

  brandTitle: {
    margin: 0,
    color: "white",
    fontSize: "24px",
    fontWeight: "900",
    letterSpacing: "-1px",
    lineHeight: "1.05",
    textAlign: "center",
    textShadow: "0 2px 10px rgba(0,0,0,0.25)",
  },

  brandSubtitle: {
    marginTop: "6px",
    color: "#84cc16",
    fontSize: "13px",
    fontWeight: "600",
    letterSpacing: "1px",
    textAlign: "center",
    textShadow: "0 0 10px rgba(132,204,22,0.35)",
  },

  userCard: {
    display: "flex",
    gap: "10px",
    padding: "10px",
    borderRadius: "18px",
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(134,239,172,0.16)",
    boxShadow: "0 12px 28px rgba(0,0,0,0.18)",
    marginBottom: "14px",
    position: "relative",
  },

  userAvatar: {
    width: "44px",
    height: "44px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #10b981, #84cc16)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "18px",
    fontWeight: "900",
    color: "white",
    flexShrink: 0,
  },

  userInfo: {
    minWidth: 0,
    flex: 1,
  },

  userLine: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    color: "#f8fafc",
    fontSize: "13px",
    fontWeight: "900",
    marginBottom: "6px",
  },

  userLineMuted: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    color: "#cbd5e1",
    fontSize: "12px",
    fontWeight: "700",
    marginBottom: "8px",
    flexWrap: "wrap",
  },

  dotSeparator: {
    color: "#64748b",
    fontWeight: "900",
  },

  membersToggle: {
    border: "none",
    background: "transparent",
    color: "#86efac",
    fontSize: "12px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "2px",
    padding: 0,
  },

  membersPopover: {
    position: "absolute",
    left: "calc(100% + 12px)",
    top: "42px",
    width: "250px",
    padding: "12px",
    borderRadius: "16px",
    background: "#0f172a",
    border: "1px solid rgba(134,239,172,0.22)",
    boxShadow: "0 18px 45px rgba(0,0,0,0.35)",
    zIndex: 50,
  },

  membersPopoverTitle: {
    color: "#e2e8f0",
    fontSize: "12px",
    fontWeight: "900",
    marginBottom: "10px",
  },

  memberPopoverItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    color: "#cbd5e1",
    fontSize: "13px",
    fontWeight: "700",
    padding: "8px 10px",
    borderRadius: "12px",
  },

  memberCurrent: {
    color: "#86efac",
    background: "rgba(16,185,129,0.12)",
    fontWeight: "900",
  },

  memberBadges: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    flexShrink: 0,
  },

  adminBadge: {
    fontSize: "11px",
    fontWeight: "900",
    padding: "5px 10px",
    borderRadius: "999px",
    background: "rgba(251,191,36,0.16)",
    color: "#facc15",
    border: "1px solid rgba(251,191,36,0.35)",
  },



  youBadge: {
    fontSize: "11px",
    fontWeight: "900",
    padding: "5px 12px",
    borderRadius: "999px",
    background:
      "linear-gradient(135deg, rgba(34,197,94,0.35), rgba(16,185,129,0.45))",
    color: "#dcfce7",
    border: "1px solid rgba(134,239,172,0.35)",
    boxShadow: "0 0 10px rgba(34,197,94,0.18)",
    minWidth: "38px",
    textAlign: "center",
    letterSpacing: "0.3px",
  },

  roleBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    padding: "5px 8px",
    borderRadius: "999px",
    background: "rgba(16,185,129,0.16)",
    color: "#86efac",
    fontSize: "11px",
    fontWeight: "900",
  },

  menu: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    flex: 1,
    marginTop: "4px",
  },

  menuItem: {
    color: "#f8fafc",
    textDecoration: "none",
    padding: "14px 18px",
    borderRadius: "18px",
    fontWeight: "750",
    cursor: "pointer",
    transition: "all 0.28s ease",
    fontSize: "16px",
    letterSpacing: "-0.2px",
    position: "relative",
    overflow: "visible",
    border: "1px solid rgba(255,255,255,0.04)",
    background:
      "linear-gradient(180deg, rgba(5,12,30,0.90), rgba(2,6,23,0.96))",
    backdropFilter: "blur(8px)",
  },

  menuItemHover: {
    background:
      "linear-gradient(90deg, rgba(16,185,129,0.16), rgba(16,185,129,0.04))",
    transform: "translateX(6px)",
    border: "1px solid rgba(74,222,128,0.18)",
    boxShadow: "0 10px 30px rgba(16,185,129,0.14)",
  },

  menuContent: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },

  activeIndicator: {
    position: "absolute",
    left: "0",
    top: "50%",
    transform: "translateY(-50%)",
    width: "5px",
    height: "42px",
    borderRadius: "0 999px 999px 0",
    background: "#4ade80",
    boxShadow: "0 0 14px rgba(74,222,128,0.55)",
    zIndex: 10,
  },

  menuIcon: {
    color: "#86efac",
    filter: "drop-shadow(0 0 10px rgba(34,197,94,0.32))",
    flexShrink: 0,
    transition: "all 0.25s ease",
  },

  menuIconActive: {
    color: "white",
    filter: "drop-shadow(0 0 8px rgba(255,255,255,0.25))",
  },

  active: {
    background: "linear-gradient(135deg, #10b981, #059669)",
    color: "white",
    fontWeight: "900",
    boxShadow: "0 14px 32px rgba(16,185,129,0.28)",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  logoutButton: {
    marginTop: "14px",
    background: "linear-gradient(135deg, #ef4444, #dc2626)",
    color: "white",
    border: "none",
    padding: "13px",
    borderRadius: "18px",
    fontWeight: "900",
    cursor: "pointer",
    transition: "all 0.25s ease",
    boxShadow: "0 12px 28px rgba(239,68,68,0.28)",
    fontSize: "17px",
  },

  logoutContent: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    fontSize: "17px",
    fontWeight: "800",
  },

  memberCount: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "18px",
    height: "18px",
    padding: "0 6px",
    borderRadius: "999px",
    background: "rgba(34,197,94,0.18)",
    border: "1px solid rgba(74,222,128,0.30)",
    color: "#86efac",
    fontSize: "13px",
    fontWeight: "900",
  },

};

