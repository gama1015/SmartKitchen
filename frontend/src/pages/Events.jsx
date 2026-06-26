import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Eye,
  FileText,
  MapPin,
  Plus,
  RefreshCw,  
  Save,
  Trash2,
  Users,
} from "lucide-react";

import HouseholdSidebar from "../components/HouseholdSidebar";

export default function Events() {
  const [events, setEvents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    event_date: "",
    location: "",
    guest_count: "",
    notes: "",
  });

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  useEffect(() => {
    loadEvents();
  }, [user?.tenantId]);

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    const thisMonth = events.filter((event) => {
      if (!event.event_date) return false;
      const d = new Date(event.event_date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;

    const totalGuests = events.reduce(
      (sum, event) => sum + Number(event.guest_count || 0),
      0
    );

    const nextEvent = events.find((event) => {
      if (!event.event_date) return false;
      const d = new Date(event.event_date);
      d.setHours(0, 0, 0, 0);
      return d >= today;
    });

    const daysUntilNext = nextEvent
      ? Math.ceil(
          (new Date(nextEvent.event_date).setHours(0, 0, 0, 0) -
            today.getTime()) /
            (1000 * 60 * 60 * 24)
        )
      : null;

    return {
      total: events.length,
      thisMonth,
      totalGuests,
      nextEvent,
      daysUntilNext,
      nextEventGuests: nextEvent ? Number(nextEvent.guest_count || 0) : null,
    };
  }, [events]);

  async function loadEvents() {
    if (!user?.tenantId) return;

    try {
      setLoading(true);

      const response = await fetch(
        `http://localhost:5000/events/${user.tenantId}`
      );

      const data = await response.json();

      if (!response.ok) {
        console.error(data.error);
        return;
      }

      setEvents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Eroare încărcare evenimente:", error);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleCreateEvent(e) {
    e.preventDefault();

    if (!user?.tenantId) {
      alert("Nu s-a găsit familia utilizatorului.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("http://localhost:5000/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenantId: user.tenantId,
          name: form.name,
          eventDate: form.event_date,
          location: form.location || null,
          prepStartDate: null,
          guestCount: form.guest_count ? Number(form.guest_count) : null,
          notes: form.notes || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Nu s-a putut salva evenimentul.");
        return;
      }

      setForm({
        name: "",
        event_date: "",
        location: "",
        guest_count: "",
        notes: "",
      });

      setShowForm(false);
      await loadEvents();
    } catch (error) {
      console.error("Eroare salvare eveniment:", error);
      alert("A apărut o eroare la salvarea evenimentului.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(eventId) {
    const confirmed = window.confirm("Sigur vrei să ștergi acest eveniment?");
    if (!confirmed) return;

    try {
      const response = await fetch(`http://localhost:5000/events/${eventId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Nu s-a putut șterge evenimentul.");
        return;
      }

      await loadEvents();
    } catch (error) {
      console.error("Eroare ștergere eveniment:", error);
      alert("A apărut o eroare la ștergerea evenimentului.");
    }
  }

  function formatDate(value) {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("ro-RO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function getStatusLabel(status) {
    const value = String(status || "").toUpperCase();

    if (value === "DRAFT") return "Draft";
    if (value === "PLANNED") return "Planificat";
    if (value === "CONFIRMED") return "Confirmat";
    if (value === "READY") return "Pregătit";
    if (value === "IN_PROGRESS") return "În desfășurare";
    if (value === "COMPLETED") return "Finalizat";
    if (value === "CANCELED") return "Anulat";

    return status || "Planificat";
  }

  function getStatusStyle(status) {
    const value = String(status || "").toUpperCase();

    if (value === "CONFIRMED" || value === "READY") {
      return { ...styles.statusPill, ...styles.statusGreen };
    }

    if (value === "COMPLETED") {
      return { ...styles.statusPill, ...styles.statusBlue };
    }

    if (value === "CANCELED") {
      return { ...styles.statusPill, ...styles.statusRed };
    }

    return { ...styles.statusPill, ...styles.statusAmber };
  }

  return (
    <div style={styles.page}>
      <HouseholdSidebar activePage="event" />

      <main style={styles.main}>
        <div style={styles.container}>
          <div style={styles.topBar}>
            <div>
              <h1 style={styles.pageTitle}>Planificare evenimente</h1>
              <p style={styles.pageSubtitle}>
                Creează evenimente, stabilește numărul de invitați și locația,
                apoi planifică meniul și generează automat lista de cumpărături.
              </p>
            </div>

            <div style={styles.topActions}>
              
              <button
                style={styles.addButton}
                onClick={() => setShowForm(true)}
              >
                <Plus size={18} />
                Creează eveniment
              </button>
            </div>
          </div>

          <section style={styles.hero}>
            <div>
              <div style={styles.iconBox}>
                <CalendarDays size={30} />
              </div>

              <h2 style={styles.heroTitle}>Evenimente Smart Kitchen</h2>

              <p style={styles.heroText}>
                Organizează mesele speciale într-un flux complet: eveniment,
                invitați, meniu, necesar ingrediente și listă de cumpărături.
              </p>
            </div>
          </section>

          <section style={styles.statsGrid}>
            <div style={styles.statCard}>
              <CalendarDays size={22} />
              <span>Evenimente planificate</span>
              <strong>{stats.total}</strong>
            </div>

            <div style={styles.statCard}>
              <FileText size={22} />
              <span>Evenimente în luna curentă</span>
              <strong>{stats.thisMonth}</strong>
            </div>

            <div style={styles.statCard}>
              <Users size={22} />
              <span>Total invitați</span>
              <strong>{stats.totalGuests}</strong>
            </div>

            <div style={styles.statCard}>
              <RefreshCw size={22} />
              <span>Următorul eveniment</span>

              {stats.nextEvent ? (
                <>
                  <strong style={styles.nextEventName}>
                    {stats.nextEvent.name}
                  </strong>

                  <div style={styles.nextEventInfo}>
                    {stats.nextEventGuests} invitați
                  </div>

                  <div style={styles.nextEventDays}>
                    {stats.daysUntilNext === 0
                      ? "Astăzi"
                      : `${stats.daysUntilNext} zile rămase`}
                  </div>
                </>
              ) : (
                <strong>-</strong>
              )}
            </div>
          </section>

          {showForm && (
            <section style={styles.formCard}>
              <div style={styles.formHeader}>
                <div>
                  <h2 style={styles.cardTitle}>Eveniment nou</h2>
                  <p style={styles.cardSubtitle}>
                    Completează datele principale ale evenimentului.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateEvent} style={styles.formGrid}>
                <label style={styles.field}>
                  <span>Nume eveniment *</span>
                  <input
                    style={styles.input}
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    placeholder="Ex: Zi de naștere, Crăciun, Grătar"
                  />
                </label>

                <label style={styles.field}>
                  <span>Data evenimentului *</span>
                  <input
                    style={styles.input}
                    type="date"
                    name="event_date"
                    value={form.event_date}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label style={styles.field}>
                  <span>Locație</span>
                  <input
                    style={styles.input}
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="Ex: Acasă, curte, restaurant, sală"
                  />
                </label>

                <label style={styles.field}>
                  <span>Număr invitați *</span>
                  <input
                    style={styles.input}
                    type="number"
                    name="guest_count"
                    value={form.guest_count}
                    onChange={handleChange}
                    min="1"
                    required
                    placeholder="Ex: 12"
                  />
                </label>

                <label style={{ ...styles.field, gridColumn: "1 / -1" }}>
                  <span>Observații</span>
                  <textarea
                    style={styles.textarea}
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Ex: meniu pentru copii, produse fără gluten, băuturi incluse"
                  />
                </label>

                <div style={styles.formActions}>
                  <button
                    type="button"
                    style={styles.cancelButton}
                    onClick={() => setShowForm(false)}
                  >
                    Anulează
                  </button>

                  <button
                    type="submit"
                    style={styles.saveButton}
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving ? "Se salvează..." : "Salvează eveniment"}
                  </button>
                </div>
              </form>
            </section>
          )}

          <section style={styles.listCard}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.cardTitle}>Evenimente planificate</h2>
                <p style={styles.cardSubtitle}>
                  Evenimentele sunt afișate cronologic, de la cel mai apropiat
                  la cel mai îndepărtat.
                </p>
              </div>

              <div style={styles.counterPill}>{events.length} evenimente</div>
            </div>

            {loading ? (
              <div style={styles.emptyBox}>
                <RefreshCw size={34} />
                <strong>Se încarcă evenimentele...</strong>
              </div>
            ) : events.length === 0 ? (
              <div style={styles.emptyBox}>
                <CalendarDays size={38} />
                <strong>Nu ai niciun eveniment planificat</strong>
                <span>
                  Apasă pe „Creează eveniment” pentru a adăuga primul
                  eveniment.
                </span>
              </div>
            ) : (
              <div style={styles.tableWrapper}>
                <div style={styles.tableHeader}>
                  <div>Data eveniment</div>
                  <div>Nume eveniment</div>
                  <div>Locație</div>
                  <div>Invitați</div>
                  <div>Data creării</div>
                  <div>Status</div>
                  <div>Acțiuni</div>
                </div>

                {events.map((event) => (
                  <div key={event.id} style={styles.tableRow}>
                    <div style={styles.dateCell}>
                      <CalendarDays size={16} />
                      {formatDate(event.event_date)}
                    </div>

                    <div>
                      <strong style={styles.eventName}>{event.name}</strong>
                      <div style={styles.eventNotes}>
                        {event.notes || "Fără observații"}
                      </div>
                    </div>

                    <div style={styles.locationCell}>
                      <MapPin size={15} />
                      {event.location || "Nespecificată"}
                    </div>

                    <div style={styles.peopleCell}>
                      <Users size={15} />
                      {Number(event.guest_count || 0)}
                    </div>

                    <div style={styles.mutedText}>
                      {formatDate(event.created_at)}
                    </div>

                    <div>
                      <span style={getStatusStyle(event.status)}>
                        {getStatusLabel(event.status)}
                      </span>
                    </div>

                    <div style={styles.actionCell}>
                      <Link
                        to={`/events/${event.id}`}
                        style={styles.detailsButton}
                      >
                        <Eye size={15} />
                        Detalii
                      </Link>

                      <button
                        style={styles.deleteButton}
                        type="button"
                        onClick={() => deleteEvent(event.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

const styles = {
  page: {
    height: "100vh",
    display: "flex",
    background: "#f8fafc",
    fontFamily: "Arial, sans-serif",
    color: "#0f172a",
    overflow: "hidden",
  },

  main: {
    flex: 1,
    height: "100vh",
    overflowY: "auto",
    overflowX: "hidden",
    padding: "24px 28px",
  },

  container: {
    maxWidth: "1400px",
    margin: "0 auto",
  },

  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "18px",
    marginBottom: "18px",
  },

  pageTitle: {
    margin: 0,
    fontSize: "30px",
    fontWeight: "900",
    letterSpacing: "-0.8px",
    color: "#0f172a",
  },

  pageSubtitle: {
    margin: "8px 0 0",
    color: "#475569",
    fontSize: "15px",
    fontWeight: "650",
    lineHeight: 1.45,
    maxWidth: "780px",
  },

  topActions: {
    display: "flex",
    gap: "10px",
    alignItems: "center",
    flexShrink: 0,
  },

  addButton: {
    border: "none",
    borderRadius: "999px",
    background: "linear-gradient(135deg, #10b981, #059669)",
    color: "white",
    padding: "11px 17px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    boxShadow: "0 12px 24px rgba(5,150,105,0.22)",
  },

  hero: {
    background: "linear-gradient(135deg, #0f172a, #10251f)",
    color: "white",
    borderRadius: "28px",
    padding: "24px 28px",
    marginBottom: "18px",
    boxShadow: "0 20px 45px rgba(15,23,42,0.18)",
  },

  iconBox: {
    width: "54px",
    height: "54px",
    borderRadius: "18px",
    background: "rgba(16,185,129,0.18)",
    color: "#86efac",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "12px",
  },

  heroTitle: {
    margin: 0,
    fontSize: "30px",
    fontWeight: "900",
    letterSpacing: "-0.8px",
  },

  heroText: {
    marginTop: "10px",
    marginBottom: 0,
    color: "#e2e8f0",
    fontSize: "15px",
    lineHeight: 1.5,
    maxWidth: "820px",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: "14px",
    marginBottom: "18px",
  },

  statCard: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "22px",
    padding: "17px",
    boxShadow: "0 10px 26px rgba(15,23,42,0.05)",
    display: "grid",
    gap: "8px",
    color: "#047857",
    minHeight: "105px",
  },

  nextEventName: {
    fontSize: "15px",
    color: "#0f172a",
    fontWeight: "900",
    lineHeight: 1.2,
  },

  nextEventInfo: {
    fontSize: "13px",
    color: "#475569",
    fontWeight: 800,
  },

  nextEventDays: {
    fontSize: "13px",
    color: "#047857",
    fontWeight: 900,
  },

  formCard: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "22px",
    marginBottom: "18px",
    boxShadow: "0 14px 34px rgba(15,23,42,0.05)",
  },

  formHeader: {
    marginBottom: "16px",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "14px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    fontSize: "13px",
    fontWeight: "900",
    color: "#334155",
  },

  input: {
    border: "1px solid #cbd5e1",
    borderRadius: "14px",
    padding: "11px 12px",
    fontSize: "14px",
    outline: "none",
    width: "100%",
    fontFamily: "inherit",
    background: "#ffffff",
    color: "#0f172a",
    boxSizing: "border-box",
  },

  textarea: {
    border: "1px solid #cbd5e1",
    borderRadius: "14px",
    padding: "11px 12px",
    fontSize: "14px",
    outline: "none",
    width: "100%",
    minHeight: "90px",
    resize: "vertical",
    fontFamily: "inherit",
    background: "#ffffff",
    color: "#0f172a",
    boxSizing: "border-box",
  },

  formActions: {
    gridColumn: "1 / -1",
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "4px",
  },

  cancelButton: {
    border: "1px solid #cbd5e1",
    background: "white",
    color: "#475569",
    borderRadius: "999px",
    padding: "10px 16px",
    fontWeight: "900",
    cursor: "pointer",
  },

  saveButton: {
    border: "none",
    background: "#059669",
    color: "white",
    borderRadius: "999px",
    padding: "10px 16px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
  },

  listCard: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "22px",
    boxShadow: "0 14px 34px rgba(15,23,42,0.05)",
    marginBottom: "28px",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
    gap: "16px",
  },

  cardTitle: {
    margin: 0,
    fontSize: "24px",
    fontWeight: "900",
    letterSpacing: "-0.4px",
    color: "#0f172a",
  },

  cardSubtitle: {
    margin: "8px 0 0",
    color: "#475569",
    fontSize: "14px",
    fontWeight: "600",
  },

  counterPill: {
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#047857",
    borderRadius: "999px",
    padding: "8px 13px",
    fontSize: "13px",
    fontWeight: "900",
    whiteSpace: "nowrap",
  },

  emptyBox: {
    minHeight: "180px",
    border: "1px dashed #cbd5e1",
    borderRadius: "20px",
    background: "#f8fafc",
    color: "#64748b",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    textAlign: "center",
  },

  tableWrapper: {
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    overflow: "hidden",
  },

  tableHeader: {
    display: "grid",
    gridTemplateColumns: "1.1fr 1.7fr 1.2fr 0.8fr 1fr 1fr 1.3fr",
    gap: "12px",
    background: "#f1f5f9",
    color: "#475569",
    fontSize: "12px",
    fontWeight: "900",
    textTransform: "uppercase",
    padding: "13px 14px",
  },

  tableRow: {
    display: "grid",
    gridTemplateColumns: "1.1fr 1.7fr 1.2fr 0.8fr 1fr 1fr 1.3fr",
    gap: "12px",
    alignItems: "center",
    padding: "14px",
    borderTop: "1px solid #e2e8f0",
    background: "#ffffff",
  },

  dateCell: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    fontWeight: "900",
    color: "#0f172a",
  },

  locationCell: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    color: "#475569",
    fontWeight: "700",
  },

  peopleCell: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    color: "#475569",
    fontWeight: "900",
  },

  eventName: {
    fontSize: "15px",
    fontWeight: "900",
    color: "#0f172a",
  },

  eventNotes: {
    marginTop: "4px",
    color: "#64748b",
    fontSize: "12px",
    fontWeight: "600",
  },

  mutedText: {
    color: "#64748b",
    fontSize: "13px",
    fontWeight: "700",
  },

  statusPill: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    padding: "7px 11px",
    fontSize: "12px",
    fontWeight: "900",
    whiteSpace: "nowrap",
  },

  statusAmber: {
    background: "#fffbeb",
    color: "#92400e",
    border: "1px solid #fde68a",
  },

  statusGreen: {
    background: "#ecfdf5",
    color: "#047857",
    border: "1px solid #bbf7d0",
  },

  statusBlue: {
    background: "#eff6ff",
    color: "#1d4ed8",
    border: "1px solid #bfdbfe",
  },

  statusRed: {
    background: "#fff1f2",
    color: "#be123c",
    border: "1px solid #fecdd3",
  },

  actionCell: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "8px",
  },

  detailsButton: {
    border: "1px solid #bbf7d0",
    background: "#ecfdf5",
    color: "#047857",
    borderRadius: "999px",
    padding: "9px 12px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    textDecoration: "none",
  },

  deleteButton: {
    width: "38px",
    height: "38px",
    borderRadius: "999px",
    border: "1px solid #fecaca",
    background: "#fff7f7",
    color: "#dc2626",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
  },
};