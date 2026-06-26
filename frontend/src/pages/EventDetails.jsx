import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Users,
  UserRound,
  MapPin,
  FileText,
  Utensils,
  ShoppingCart,
  PackageCheck,
  Plus,
  Save,
  Trash2,
  Info,
} from "lucide-react";

import HouseholdSidebar from "../components/HouseholdSidebar";

const allergyOptions = [
  "Arahide",
  "Nuci",
  "Ouă",
  "Lapte",
  "Gluten",
  "Lactoză",
  "Soia",
  "Pește",
  "Crustacee",
  "Susan",
  "Țelină",
  "Muștar",
  "Lupin",
  "Moluște",
];

const FASTING_MARKER = "[FASTING]";
const NO_BEEF_MARKER = "[NO_BEEF]";
const NO_FISH_MARKER = "[NO_FISH]";

const initialGroupForm = {
  headcount: "",
  portionFactor: "1",
  ageCategory: "ADULT",
  dietType: "OMNIVORE",
  noPork: false,
  noBeef: false,
  noFish: false,
  selectedAllergies: [],
  allergyOther: "",
  dietaryNotes: "",
};

export default function EventDetails() {
  const { id } = useParams();

  const [event, setEvent] = useState(null);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingGroup, setSavingGroup] = useState(false);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupForm, setGroupForm] = useState(initialGroupForm);

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  useEffect(() => {
    loadEvent();
  }, [id]);

  const groupStats = useMemo(() => {
    const totalGuests = Number(event?.guest_count || 0);

    const classifiedGuests = groups.reduce(
      (sum, group) => sum + Number(group.headcount || 0),
      0
    );

    const unclassifiedGuests = Math.max(0, totalGuests - classifiedGuests);

    const weightedPortions = groups.reduce((sum, group) => {
      return (
        sum +
        Number(group.headcount || 0) * Number(group.portion_factor || 1)
      );
    }, 0);

    return {
      totalGuests,
      classifiedGuests,
      unclassifiedGuests,
      weightedPortions,
      isComplete: totalGuests > 0 && classifiedGuests === totalGuests,
      isOverLimit: classifiedGuests > totalGuests,
    };
  }, [event, groups]);

  async function loadEvent() {
    if (!user?.tenantId || !id) return;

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

      const foundEvent = Array.isArray(data)
        ? data.find((item) => item.id === id)
        : null;

      setEvent(foundEvent || null);

      if (foundEvent) {
        await loadGroups(foundEvent.id);
      }
    } catch (error) {
      console.error("Eroare încărcare detalii eveniment:", error);
    } finally {
      setLoading(false);
    }
  }

  async function loadGroups(eventId) {
    try {
      const response = await fetch(
        `http://localhost:5000/event-groups/${eventId}`
      );

      const data = await response.json();

      if (!response.ok) {
        console.error(data.error);
        return;
      }

      setGroups(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Eroare încărcare categorii invitați:", error);
    }
  }

  function handleGroupChange(e) {
    const { name, value, type, checked } = e.target;

    if (name === "dietType") {
      setGroupForm((prev) => ({
        ...prev,
        dietType: value,
        noPork: value === "OMNIVORE" ? prev.noPork : false,
        noBeef: value === "OMNIVORE" ? prev.noBeef : false,
        noFish:
          value === "OMNIVORE" || value === "FASTING" ? prev.noFish : false,
      }));

      return;
    }

    setGroupForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handleAllergyChange(e) {
    const values = Array.from(e.target.selectedOptions).map(
      (option) => option.value
    );

    setGroupForm((prev) => ({
      ...prev,
      selectedAllergies: values,
    }));
  }

  function getAgeCategoryLabel(value) {
    const code = String(value || "").toUpperCase();

    if (code === "ADULT") return "Adulți";
    if (code === "TEEN") return "Adolescenți";
    if (code === "CHILD") return "Copii";
    if (code === "SENIOR") return "Seniori";

    return "Nespecificat";
  }

  function buildGroupName(form) {
    return getAgeCategoryLabel(form.ageCategory);
  }

  function buildAllergiesText(form) {
    const selected = Array.isArray(form.selectedAllergies)
      ? form.selectedAllergies
      : [];

    const otherValues = String(form.allergyOther || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const allValues = [...selected, ...otherValues];

    return allValues.length > 0 ? allValues.join(", ") : null;
  }

  function buildDietaryNotes(form) {
    const notes = String(form.dietaryNotes || "").trim();
    const markers = [];

    if (form.dietType === "FASTING") {
      markers.push(FASTING_MARKER);
    }

    if (form.noBeef) {
      markers.push(NO_BEEF_MARKER);
    }

    if (form.noFish) {
      markers.push(NO_FISH_MARKER);
    }

    const markerText = markers.join(" ");

    if (markerText && notes) {
      return `${markerText} ${notes}`;
    }

    if (markerText) {
      return markerText;
    }

    return notes || null;
  }

  function cleanDietaryNotes(value) {
    return String(value || "")
      .replace(FASTING_MARKER, "")
      .replace(NO_BEEF_MARKER, "")
      .replace(NO_FISH_MARKER, "")
      .trim();
  }

  async function handleAddGroup(e) {
    e.preventDefault();

    if (!event?.id) return;

    if (!groupForm.headcount) {
      alert("Numărul de persoane este obligatoriu.");
      return;
    }

    try {
      setSavingGroup(true);

      const response = await fetch("http://localhost:5000/event-groups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventId: event.id,
          groupName: buildGroupName(groupForm),
          headcount: Number(groupForm.headcount),
          portionFactor: Number(groupForm.portionFactor || 1),
          ageCategory: groupForm.ageCategory,
          isVegetarian: groupForm.dietType === "VEGETARIAN",
          isVegan: groupForm.dietType === "VEGAN",
          noPork: groupForm.dietType === "OMNIVORE" ? groupForm.noPork : false,
          noGluten: false,
          noLactose: false,
          allergies: buildAllergiesText(groupForm),
          dietaryNotes: buildDietaryNotes(groupForm),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Nu s-a putut salva categoria de invitați.");
        return;
      }

      setGroupForm(initialGroupForm);
      setShowGroupForm(false);
      await loadGroups(event.id);
    } catch (error) {
      console.error("Eroare salvare categorie invitați:", error);
      alert("A apărut o eroare la salvarea categoriei de invitați.");
    } finally {
      setSavingGroup(false);
    }
  }

  async function deleteGroup(groupId) {
    const confirmed = window.confirm(
      "Sigur vrei să ștergi această categorie de invitați?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/event-groups/${groupId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Nu s-a putut șterge categoria.");
        return;
      }

      await loadGroups(event.id);
    } catch (error) {
      console.error("Eroare ștergere categorie invitați:", error);
      alert("A apărut o eroare la ștergerea categoriei.");
    }
  }

  function formatDate(value) {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("ro-RO", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function formatNumber(value) {
    const number = Number(value || 0);

    return number.toLocaleString("ro-RO", {
      maximumFractionDigits: 2,
    });
  }

  function getStatusLabel(status) {
    const value = String(status || "").toUpperCase();

    if (value === "PLANNED") return "Planificat";
    if (value === "CONFIRMED") return "Confirmat";
    if (value === "READY") return "Pregătit";
    if (value === "IN_PROGRESS") return "În desfășurare";
    if (value === "COMPLETED") return "Finalizat";
    if (value === "CANCELED") return "Anulat";

    return status || "Planificat";
  }

  function getGroupProfileType(group) {
    const notes = String(group.dietary_notes || "");

    if (group.is_vegan) return "VEGAN";
    if (group.is_vegetarian) return "VEGETARIAN";
    if (notes.includes(FASTING_MARKER)) return "FASTING";

    return "OMNIVORE";
  }

  function getProfileIconStyle(group) {
    const type = getGroupProfileType(group);

    if (type === "FASTING") return styles.categoryIconFasting;
    if (type === "VEGETARIAN") return styles.categoryIconVegetarian;
    if (type === "VEGAN") return styles.categoryIconVegan;

    return styles.categoryIconOmnivore;
  }

  function getRestrictionBadges(group) {
    const badges = [];
    const notes = String(group.dietary_notes || "");

    if (notes.includes(FASTING_MARKER)) badges.push("De post");
    if (group.is_vegetarian) badges.push("Vegetarian");
    if (group.is_vegan) badges.push("Vegan");
    if (group.no_pork) badges.push("Fără porc");
    if (notes.includes(NO_BEEF_MARKER)) badges.push("Fără vită");
    if (notes.includes(NO_FISH_MARKER)) badges.push("Fără pește");

    if (group.no_gluten) badges.push("Fără gluten");
    if (group.no_lactose) badges.push("Fără lactoză");

    if (group.allergies) {
      badges.push(`Alergii/intoleranțe: ${group.allergies}`);
    }

    return badges;
  }

  function getBadgeStyle(badge) {
    if (badge.includes("De post")) return styles.fastingBadge;
    if (badge.includes("Vegan")) return styles.veganBadge;
    if (badge.includes("Vegetarian")) return styles.vegetarianBadge;
    if (badge.includes("Alergii")) return styles.allergyBadge;
    if (
      badge.includes("Fără porc") ||
      badge.includes("Fără vită") ||
      badge.includes("Fără pește")
    ) {
      return styles.restrictionBlueBadge;
    }

    return styles.restrictionBadge;
  }

  if (loading) {
    return (
      <div style={styles.page}>
        <HouseholdSidebar activePage="event" />

        <main style={styles.main}>
          <div style={styles.container}>
            <div style={styles.loadingCard}>
              Se încarcă detaliile evenimentului...
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!event) {
    return (
      <div style={styles.page}>
        <HouseholdSidebar activePage="event" />

        <main style={styles.main}>
          <div style={styles.container}>
            <Link to="/events" style={styles.backButton}>
              <ArrowLeft size={18} />
              Înapoi la lista de evenimente
            </Link>

            <div style={styles.emptyCard}>
              <h2>Evenimentul nu a fost găsit</h2>
              <p>
                Este posibil să fi fost șters sau să nu aparțină gospodăriei
                tale.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <HouseholdSidebar activePage="event" />

      <main style={styles.main}>
        <div style={styles.container}>
          <div style={styles.topBar}>
            <Link to="/events" style={styles.backButton}>
              <ArrowLeft size={18} />
              Înapoi la lista de evenimente
            </Link>
          </div>

          <section style={styles.hero}>
            <div style={styles.iconBox}>
              <CalendarDays size={30} />
            </div>

            <h1 style={styles.heroTitle}>{event.name}</h1>

            <p style={styles.heroText}>
              Gestionează invitații, meniul, necesarul de ingrediente și lista
              de cumpărături pentru acest eveniment.
            </p>
          </section>

          <section style={styles.infoGrid}>
            <div style={styles.infoCard}>
              <CalendarDays size={22} />
              <span>Data evenimentului</span>
              <strong>{formatDate(event.event_date)}</strong>
            </div>

            <div style={styles.infoCard}>
              <Users size={22} />
              <span>Invitați</span>
              <strong>{Number(event.guest_count || 0)}</strong>
            </div>

            <div style={styles.infoCard}>
              <MapPin size={22} />
              <span>Locație</span>
              <strong>{event.location || "Nespecificată"}</strong>
            </div>

            <div style={styles.infoCard}>
              <FileText size={22} />
              <span>Status</span>
              <strong>{getStatusLabel(event.status)}</strong>
            </div>
          </section>

          <section style={styles.mainGrid}>
            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <h2 style={styles.sectionTitle}>Categorii invitați</h2>

                <button
                  style={styles.secondaryButton}
                  onClick={() => setShowGroupForm((prev) => !prev)}
                >
                  <Plus size={16} />
                  Adaugă categorie
                </button>
              </div>

              <p style={styles.sectionDescription}>
                Organizează invitații pe categorii și restricții.
              </p>

              <div style={styles.groupStatsGrid}>
                <div style={styles.groupStatBox}>
                  <span>Total invitați</span>
                  <strong>{groupStats.totalGuests}</strong>
                </div>

                <div style={styles.groupStatBox}>
                  <span>Clasificați</span>
                  <strong>{groupStats.classifiedGuests}</strong>
                </div>

                <div
                  style={{
                    ...styles.groupStatBox,
                    ...(groupStats.isOverLimit ? styles.groupStatWarning : {}),
                  }}
                >
                  <span>
                    {groupStats.isOverLimit ? "Depășire" : "Neclasificați"}
                  </span>
                  <strong>
                    {groupStats.isOverLimit
                      ? groupStats.classifiedGuests - groupStats.totalGuests
                      : groupStats.unclassifiedGuests}
                  </strong>
                </div>

                <div style={styles.groupStatBox}>
                  <span>Porții estimate</span>
                  <strong>{formatNumber(groupStats.weightedPortions)}</strong>
                </div>
              </div>

              {groupStats.isOverLimit && (
                <div style={styles.warningBox}>
                  Numărul de persoane clasificate depășește totalul invitaților.
                  Verifică valorile introduse.
                </div>
              )}

              {!groupStats.isOverLimit && groupStats.unclassifiedGuests > 0 && (
                <div style={styles.infoBox}>
                  Mai ai {groupStats.unclassifiedGuests} invitați neclasificați.
                </div>
              )}

              {!groupStats.isOverLimit && groupStats.isComplete && (
                <div style={styles.successBox}>
                  Clasificarea invitaților este completă. Poți configura meniul
                  evenimentului.
                </div>
              )}

              {showGroupForm && (
                <form style={styles.groupForm} onSubmit={handleAddGroup}>
                  <label style={styles.field}>
                    <span>Categorie invitați</span>
                    <select
                      style={styles.input}
                      name="ageCategory"
                      value={groupForm.ageCategory}
                      onChange={handleGroupChange}
                    >
                      <option value="ADULT">Adulți</option>
                      <option value="TEEN">Adolescenți</option>
                      <option value="CHILD">Copii</option>
                      <option value="SENIOR">Seniori</option>
                    </select>
                  </label>

                  <label style={styles.field}>
                    <span>Persoane *</span>
                    <input
                      style={styles.input}
                      type="number"
                      name="headcount"
                      min="1"
                      value={groupForm.headcount}
                      onChange={handleGroupChange}
                      placeholder="Ex: 8"
                      required
                    />
                  </label>

                  <label style={styles.field}>
                    <span>Factor porție</span>
                    <select
                      style={styles.input}
                      name="portionFactor"
                      value={groupForm.portionFactor}
                      onChange={handleGroupChange}
                    >
                      <option value="1">1.0 - porție normală</option>
                      <option value="0.5">0.5 - jumătate porție</option>
                      <option value="0.75">0.75 - porție redusă</option>
                      <option value="1.25">1.25 - porție mărită</option>
                    </select>
                  </label>

                  <div style={styles.fullWidthField}>
                    <span>Tip alimentație</span>

                    <div style={styles.radioGridFour}>
                      <label style={styles.radioLabel}>
                        <input
                          type="radio"
                          name="dietType"
                          value="OMNIVORE"
                          checked={groupForm.dietType === "OMNIVORE"}
                          onChange={handleGroupChange}
                        />
                        Omnivor
                      </label>

                      <label style={styles.radioLabel}>
                        <input
                          type="radio"
                          name="dietType"
                          value="FASTING"
                          checked={groupForm.dietType === "FASTING"}
                          onChange={handleGroupChange}
                        />
                        De post
                      </label>

                      <label style={styles.radioLabel}>
                        <input
                          type="radio"
                          name="dietType"
                          value="VEGETARIAN"
                          checked={groupForm.dietType === "VEGETARIAN"}
                          onChange={handleGroupChange}
                        />
                        Vegetarian
                      </label>

                      <label style={styles.radioLabel}>
                        <input
                          type="radio"
                          name="dietType"
                          value="VEGAN"
                          checked={groupForm.dietType === "VEGAN"}
                          onChange={handleGroupChange}
                        />
                        Vegan
                      </label>
                    </div>
                  </div>

                  {(groupForm.dietType === "OMNIVORE" ||
                    groupForm.dietType === "FASTING") && (
                    <div style={styles.fullWidthField}>
                      <span>Restricții suplimentare</span>

                      <div style={styles.checkboxGridDynamic}>
                        {groupForm.dietType === "OMNIVORE" && (
                          <>
                            <label style={styles.checkboxLabel}>
                              <input
                                type="checkbox"
                                name="noPork"
                                checked={groupForm.noPork}
                                onChange={handleGroupChange}
                              />
                              Fără porc
                            </label>

                            <label style={styles.checkboxLabel}>
                              <input
                                type="checkbox"
                                name="noBeef"
                                checked={groupForm.noBeef}
                                onChange={handleGroupChange}
                              />
                              Fără carne de vită
                            </label>
                          </>
                        )}

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            name="noFish"
                            checked={groupForm.noFish}
                            onChange={handleGroupChange}
                          />
                          {groupForm.dietType === "FASTING"
                            ? "Fără pește (post strict)"
                            : "Fără pește"}
                        </label>
                      </div>
                    </div>
                  )}

                  <label style={styles.fullWidthField}>
                    <span>Alergii / intoleranțe</span>

                    <select
                      multiple
                      style={styles.multiSelect}
                      name="selectedAllergies"
                      value={groupForm.selectedAllergies}
                      onChange={handleAllergyChange}
                    >
                      {allergyOptions.map((option) => (
                        <option value={option} key={option}>
                          {option}
                        </option>
                      ))}
                    </select>

                    <small style={styles.helperText}>
                      Ține apăsat Ctrl pentru a selecta mai multe opțiuni.
                    </small>
                  </label>

                  <label style={styles.fullWidthField}>
                    <span>Altele alergii / intoleranțe</span>
                    <input
                      style={styles.input}
                      name="allergyOther"
                      value={groupForm.allergyOther}
                      onChange={handleGroupChange}
                      placeholder="Ex: kiwi, mango, căpșuni"
                    />
                  </label>

                  <label style={styles.fullWidthField}>
                    <span>Observații</span>
                    <input
                      style={styles.input}
                      name="dietaryNotes"
                      value={groupForm.dietaryNotes}
                      onChange={handleGroupChange}
                      placeholder="Ex: preferă meniu ușor, fără prăjeli"
                    />
                  </label>

                  <div style={styles.groupFormActions}>
                    <button
                      type="button"
                      style={styles.cancelButton}
                      onClick={() => {
                        setGroupForm(initialGroupForm);
                        setShowGroupForm(false);
                      }}
                    >
                      Anulează
                    </button>

                    <button
                      type="submit"
                      style={styles.saveButton}
                      disabled={savingGroup}
                    >
                      <Save size={16} />
                      {savingGroup ? "Se salvează..." : "Adaugă categoria"}
                    </button>
                  </div>
                </form>
              )}

              {groups.length === 0 ? (
                <div style={styles.placeholderBox}>
                  <Users size={34} />
                  <strong>Nicio categorie definită</strong>
                  <span>
                    Clasifică invitații pentru a genera automat meniul și
                    necesarul de ingrediente.
                  </span>
                </div>
              ) : (
                <>
                  <div style={styles.groupTable}>
                    <div style={styles.groupTableHeader}>
                      <div>Categorie</div>
                      <div style={styles.centerHeader}>Persoane</div>
                      <div style={styles.centerHeader}>Factor porție</div>
                      <div>Profil alimentar</div>
                      <div>Acțiuni</div>
                    </div>

                    {groups.map((group) => {
                      const badges = getRestrictionBadges(group);
                      const notes = cleanDietaryNotes(group.dietary_notes);

                      return (
                        <div style={styles.groupTableRow} key={group.id}>
                          <div style={styles.categoryCell}>
                            <div
                              style={{
                                ...styles.categoryIcon,
                                ...getProfileIconStyle(group),
                              }}
                            >
                              <UserRound size={18} />
                            </div>

                            <strong>
                              {getAgeCategoryLabel(group.age_category)}
                            </strong>
                          </div>

                          <div style={styles.numberCell}>
                            {Number(group.headcount || 0)}
                          </div>

                          <div style={styles.numberCell}>
                            {Number(group.portion_factor || 1)}
                          </div>

                          <div>
                            <div style={styles.badgeWrap}>
                              {badges.length === 0 ? (
                                <span style={styles.mutedBadge}>
                                  Fără restricții
                                </span>
                              ) : (
                                badges.map((badge) => (
                                  <span
                                    style={getBadgeStyle(badge)}
                                    key={badge}
                                  >
                                    {badge}
                                  </span>
                                ))
                              )}
                            </div>

                            {notes && (
                              <div style={styles.groupNotes}>{notes}</div>
                            )}
                          </div>

                          <div style={styles.groupActions}>
                            <button
                              style={styles.deleteSmallButton}
                              type="button"
                              onClick={() => deleteGroup(group.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={styles.infoHintBox}>
                    <div style={styles.infoHintIcon}>
                      <Info size={18} />
                    </div>

                    <div>
                      <strong>Categorii alimentare</strong>
                      <p>
                        Fiecare categorie poate avea un meniu diferit.
                        Necesarul de ingrediente va fi calculat separat pentru
                        fiecare categorie.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <div>
                  <h2>Meniu eveniment</h2>
                  <p>Alege rețetele care vor fi servite.</p>
                </div>

                <button
                  style={
                    groupStats.isComplete && !groupStats.isOverLimit
                      ? styles.secondaryButton
                      : styles.disabledButton
                  }
                  disabled={!groupStats.isComplete || groupStats.isOverLimit}
                >
                  <Plus size={16} />
                  Adaugă rețetă
                </button>
              </div>

              <div style={styles.placeholderBox}>
                <Utensils size={34} />

                {groupStats.isComplete && !groupStats.isOverLimit ? (
                  <>
                    <strong>Nicio rețetă adăugată</strong>
                    <span>
                      Invitații sunt clasificați. Poți adăuga meniul pentru
                      fiecare categorie.
                    </span>
                  </>
                ) : (
                  <>
                    <strong>Clasifică invitații înainte de meniu</strong>
                    <span>
                      Meniul va fi activ după ce totalul categoriilor este egal
                      cu totalul invitaților.
                    </span>
                  </>
                )}
              </div>
            </div>

            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <div>
                  <h2>Necesar ingrediente</h2>
                  <p>Calcul automat pe baza meniului și invitaților.</p>
                </div>

                <button style={styles.disabledButton}>
                  <PackageCheck size={16} />
                  Generează necesar
                </button>
              </div>

              <div style={styles.placeholderBox}>
                <PackageCheck size={34} />
                <strong>Necesarul nu este generat încă</strong>
                <span>Adaugă mai întâi rețete în meniul evenimentului.</span>
              </div>
            </div>

            <div style={styles.panel}>
              <div style={styles.panelHeader}>
                <div>
                  <h2>Lista de cumpărături</h2>
                  <p>Compară necesarul cu stocul existent.</p>
                </div>

                <button style={styles.disabledButton}>
                  <ShoppingCart size={16} />
                  Generează listă
                </button>
              </div>

              <div style={styles.placeholderBox}>
                <ShoppingCart size={34} />
                <strong>Lista nu este generată încă</strong>
                <span>
                  După calculul necesarului, aplicația va determina ce lipsește
                  din stoc.
                </span>
              </div>
            </div>
          </section>

          <section style={styles.notesCard}>
            <h2>Observații</h2>
            <p>{event.notes || "Nu există observații pentru acest eveniment."}</p>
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
    marginBottom: "18px",
  },

  backButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    textDecoration: "none",
    color: "#047857",
    fontWeight: "900",
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    borderRadius: "999px",
    padding: "10px 15px",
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

  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: "14px",
    marginBottom: "18px",
  },

  infoCard: {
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

  mainGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "18px",
    marginBottom: "18px",
  },

  panel: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "22px",
    boxShadow: "0 14px 34px rgba(15,23,42,0.05)",
  },

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    marginBottom: "18px",
  },

  sectionTitle: {
    margin: 0,
    fontSize: "22px",
    fontWeight: "900",
    color: "#0f172a",
  },

  sectionDescription: {
    marginTop: "-4px",
    marginBottom: "18px",
    color: "#475569",
    fontSize: "15px",
  },

  secondaryButton: {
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
    whiteSpace: "nowrap",
  },

  disabledButton: {
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
    color: "#94a3b8",
    borderRadius: "999px",
    padding: "9px 12px",
    fontWeight: "900",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    whiteSpace: "nowrap",
    cursor: "not-allowed",
  },

  placeholderBox: {
    minHeight: "130px",
    border: "1px dashed #cbd5e1",
    borderRadius: "18px",
    background: "#f8fafc",
    color: "#64748b",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    textAlign: "center",
    padding: "18px",
  },

  groupStatsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: "10px",
    marginBottom: "12px",
  },

  groupStatBox: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "11px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    color: "#047857",
    fontWeight: "800",
    textAlign: "center",
  },

  groupStatWarning: {
    background: "#fff7ed",
    border: "1px solid #fed7aa",
    color: "#ea580c",
  },

  warningBox: {
    background: "#fff7ed",
    border: "1px solid #fed7aa",
    color: "#ea580c",
    borderRadius: "14px",
    padding: "10px 12px",
    fontSize: "13px",
    fontWeight: "800",
    marginBottom: "12px",
  },

  infoBox: {
    background: "#eff6ff",
    border: "1px solid #bfdbfe",
    color: "#2563eb",
    borderRadius: "14px",
    padding: "10px 12px",
    fontSize: "13px",
    fontWeight: "800",
    marginBottom: "12px",
  },

  successBox: {
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#047857",
    borderRadius: "14px",
    padding: "10px 12px",
    fontSize: "13px",
    fontWeight: "800",
    marginBottom: "12px",
  },

  groupForm: {
    display: "grid",
    gridTemplateColumns: "1.2fr 0.9fr 1fr",
    gap: "12px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    padding: "14px",
    marginBottom: "14px",
    boxShadow: "0 6px 16px rgba(15,23,42,0.04)",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    fontSize: "13px",
    fontWeight: "900",
    color: "#334155",
  },

  fullWidthField: {
    gridColumn: "1 / -1",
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
    padding: "10px 11px",
    fontSize: "14px",
    outline: "none",
    width: "100%",
    fontFamily: "inherit",
    background: "#ffffff",
    color: "#0f172a",
    boxSizing: "border-box",
  },

  multiSelect: {
    border: "1px solid #cbd5e1",
    borderRadius: "14px",
    padding: "10px 11px",
    fontSize: "14px",
    outline: "none",
    width: "100%",
    minHeight: "98px",
    fontFamily: "inherit",
    background: "#ffffff",
    color: "#0f172a",
    boxSizing: "border-box",
  },

  helperText: {
    color: "#64748b",
    fontSize: "12px",
    fontWeight: "700",
  },

  radioGridFour: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: "10px",
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: "14px",
    padding: "11px",
  },

  radioLabel: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    fontSize: "13px",
    fontWeight: "800",
    color: "#334155",
  },

  checkboxGridDynamic: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "10px",
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: "14px",
    padding: "11px",
  },

  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    fontSize: "13px",
    fontWeight: "800",
    color: "#334155",
  },

  groupFormActions: {
    gridColumn: "1 / -1",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "12px",
    marginTop: "8px",
  },

  cancelButton: {
    border: "1px solid #cbd5e1",
    background: "white",
    color: "#475569",
    borderRadius: "999px",
    padding: "9px 14px",
    fontWeight: "900",
    cursor: "pointer",
  },

  saveButton: {
    border: "none",
    background: "#059669",
    color: "white",
    borderRadius: "999px",
    padding: "9px 14px",
    fontWeight: "900",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
  },

  groupTable: {
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    overflow: "hidden",
  },

  groupTableHeader: {
    display: "grid",
    gridTemplateColumns: "1.1fr 0.65fr 0.75fr 2fr 0.55fr",
    gap: "10px",
    background: "#f1f5f9",
    color: "#475569",
    fontSize: "12px",
    fontWeight: "900",
    textTransform: "uppercase",
    padding: "11px 12px",
  },

  groupTableRow: {
    display: "grid",
    gridTemplateColumns: "1.1fr 0.65fr 0.75fr 2fr 0.55fr",
    gap: "10px",
    alignItems: "center",
    borderTop: "1px solid #e2e8f0",
    padding: "12px",
    fontSize: "14px",
  },

  categoryCell: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  categoryIcon: {
    width: "38px",
    height: "38px",
    borderRadius: "999px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  categoryIconOmnivore: {
    background: "#eff6ff",
    border: "1px solid #bfdbfe",
    color: "#2563eb",
  },

  categoryIconFasting: {
    background: "#f3e8ff",
    border: "1px solid #d8b4fe",
    color: "#7c3aed",
  },

  categoryIconVegetarian: {
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#16a34a",
  },

  categoryIconVegan: {
    background: "#dcfce7",
    border: "1px solid #86efac",
    color: "#15803d",
  },

  centerHeader: {
    textAlign: "center",
  },

  numberCell: {
    textAlign: "center",
    fontWeight: "700",
  },

  badgeWrap: {
    display: "flex",
    flexWrap: "wrap",
    gap: "6px",
  },

  restrictionBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#047857",
    padding: "5px 8px",
    fontSize: "11px",
    fontWeight: "900",
  },

  restrictionBlueBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    background: "#eff6ff",
    border: "1px solid #bfdbfe",
    color: "#2563eb",
    padding: "5px 8px",
    fontSize: "11px",
    fontWeight: "900",
  },

  fastingBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    background: "#f3e8ff",
    border: "1px solid #d8b4fe",
    color: "#7c3aed",
    padding: "5px 8px",
    fontSize: "11px",
    fontWeight: "900",
  },

  vegetarianBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    color: "#16a34a",
    padding: "5px 8px",
    fontSize: "11px",
    fontWeight: "900",
  },

  veganBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    background: "#dcfce7",
    border: "1px solid #86efac",
    color: "#15803d",
    padding: "5px 8px",
    fontSize: "11px",
    fontWeight: "900",
  },

  allergyBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    background: "#fff7ed",
    border: "1px solid #fed7aa",
    color: "#ea580c",
    padding: "5px 8px",
    fontSize: "11px",
    fontWeight: "900",
  },

  mutedBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: "999px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    color: "#64748b",
    padding: "5px 8px",
    fontSize: "11px",
    fontWeight: "900",
  },

  groupNotes: {
    marginTop: "6px",
    color: "#64748b",
    fontSize: "12px",
    fontWeight: "700",
  },

  groupActions: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    height: "100%",
  },

  deleteSmallButton: {
    width: "34px",
    height: "34px",
    borderRadius: "999px",
    border: "1px solid #fecaca",
    background: "#fff7f7",
    color: "#dc2626",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
  },

  infoHintBox: {
    marginTop: "12px",
    border: "1px solid #bfdbfe",
    background: "#eff6ff",
    color: "#334155",
    borderRadius: "16px",
    padding: "12px 14px",
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
  },

  infoHintIcon: {
    width: "30px",
    height: "30px",
    borderRadius: "999px",
    background: "#dbeafe",
    color: "#2563eb",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  notesCard: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "22px",
    boxShadow: "0 14px 34px rgba(15,23,42,0.05)",
    marginBottom: "28px",
  },

  emptyCard: {
    marginTop: "18px",
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "28px",
  },

  loadingCard: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "28px",
    boxShadow: "0 14px 34px rgba(15,23,42,0.05)",
    color: "#475569",
    fontWeight: "800",
  },
};

