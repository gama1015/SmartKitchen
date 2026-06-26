import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import HouseholdSidebar from "../components/HouseholdSidebar";

const API_BASE_URL = "http://localhost:5000";
const EXPIRING_SOON_DAYS = 2;

const emptyForm = {
  ingredientId: "",
  quantity: "",
  uomId: "",
  batchCode: "",
  supplierName: "",
  purchaseDate: "",
  location: "fridge",
  isOpened: false,
  unitPrice: "",
  notes: "",
};

export default function Stocks() {
  const navigate = useNavigate();

  const [stockItems, setStockItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [uoms, setUoms] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [wasteLoadingId, setWasteLoadingId] = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState(null);
  const [zoomImage, setZoomImage] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");

  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [expiryFilter, setExpiryFilter] = useState("ALL");
  const [openedOnly, setOpenedOnly] = useState(false);
  const [wasteConfirmBatch, setWasteConfirmBatch] = useState(null);

  const [adjustIngredient, setAdjustIngredient] = useState(null);
  const [adjustQuantity, setAdjustQuantity] = useState("");
  const [adjustReason, setAdjustReason] = useState("Inventar fizic");
  const [adjustError, setAdjustError] = useState("");
  const [adjustSaving, setAdjustSaving] = useState(false);

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  useEffect(() => {
    if (user?.tenantId) {
      loadStock();
      loadFormData();
    }
  }, [user?.tenantId]);

  async function loadStock() {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/inventory-stock?tenantId=${user?.tenantId}`
      );

      const data = await response.json();

      if (!response.ok) {
        console.error(data.error || "Eroare încărcare stoc.");
        return;
      }

      setStockItems(data);
    } catch (error) {
      console.error("Eroare:", error);
    } finally {
      setLoading(false);
    }
  }

  async function loadFormData() {
    try {
      const [ingredientsResponse, uomResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/ingredients`),
        fetch(`${API_BASE_URL}/uom`),
      ]);

      const ingredientsData = await ingredientsResponse.json();
      const uomData = await uomResponse.json();

      setIngredients(ingredientsData);
      setUoms(uomData);
    } catch (error) {
      console.error("Eroare încărcare date formular:", error);
    }
  }

  function openAddModal() {
    const today = new Date().toISOString().slice(0, 10);

    setForm({
      ...emptyForm,
      purchaseDate: today,
    });

    setFormError("");
    setShowAddModal(true);
  }

  function closeAddModal() {
    if (saving) return;
    setShowAddModal(false);
    setFormError("");
  }

  function handleFormChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function parseNumber(value) {
    if (value === "" || value === null || value === undefined) return null;
    return Number(String(value).replace(",", "."));
  }

  async function handleAddStock(event) {
    event.preventDefault();
    setFormError("");

    if (!form.ingredientId || !form.quantity || !form.uomId) {
      setFormError("Ingredientul, cantitatea și UM sunt obligatorii.");
      return;
    }

    const quantityValue = parseNumber(form.quantity);
    const unitPriceValue = parseNumber(form.unitPrice);

    if (!quantityValue || quantityValue <= 0) {
      setFormError("Cantitatea trebuie să fie mai mare decât 0.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_BASE_URL}/inventory-batches`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenantId: user?.tenantId,
          ingredientId: form.ingredientId,
          quantity: quantityValue,
          uomId: form.uomId,
          batchCode: form.batchCode || null,
          supplierName: form.supplierName || null,
          purchaseDate: form.purchaseDate || null,
          receivedDate: form.purchaseDate || null,
          expiryDate: null,
          location: form.location || null,
          isOpened: form.isOpened,
          unitPrice: unitPriceValue,
          notes: form.notes || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setFormError(data.error || "Nu s-a putut adăuga în stoc.");
        return;
      }

      setShowAddModal(false);
      setForm(emptyForm);
      await loadStock();
    } catch (error) {
      console.error("Eroare salvare stoc:", error);
      setFormError("A apărut o eroare la salvare.");
    } finally {
      setSaving(false);
    }
  }

  function requestRegisterWaste(batch) {
    setWasteConfirmBatch(batch);
  }

  async function confirmRegisterWaste() {
    if (!wasteConfirmBatch) return;

    const batchId = wasteConfirmBatch.batch_id;

    try {
      setWasteLoadingId(batchId);

      const response = await fetch(
        `${API_BASE_URL}/inventory-batches/${batchId}/waste`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.error || "Nu s-a putut înregistra pierderea.");
        return;
      }

      setWasteConfirmBatch(null);
      await loadStock();
      setSelectedIngredient(null);
    } catch (error) {
      console.error("Eroare la înregistrarea pierderii:", error);
      alert("A apărut o eroare la înregistrarea pierderii.");
    } finally {
      setWasteLoadingId(null);
    }
  }

  function handleUseSoon(batch) {
    navigate(
      `/recipes?ingredient=${encodeURIComponent(
        batch.ingredient_name
      )}&expiring=true`
    );
  }

  function openAdjustModal(ingredient) {
    setAdjustIngredient(ingredient);
    setAdjustQuantity(String(ingredient.totalQuantity || ""));
    setAdjustReason("Inventar fizic");
    setAdjustError("");
  }

  function closeAdjustModal() {
    if (adjustSaving) return;
    setAdjustIngredient(null);
    setAdjustQuantity("");
    setAdjustReason("Inventar fizic");
    setAdjustError("");
  }

  async function handleAdjustStock(event) {
    event.preventDefault();

    if (!adjustIngredient) return;

    const realQuantity = parseNumber(adjustQuantity);

    if (realQuantity === null || realQuantity < 0) {
      setAdjustError("Introdu o cantitate reală validă.");
      return;
    }

    if (!adjustIngredient.batches?.[0]?.uom_id) {
      setAdjustError("Nu s-a putut identifica unitatea de măsură pentru ajustare.");
      return;
    }

    try {
      setAdjustSaving(true);
      setAdjustError("");

      const response = await fetch(`${API_BASE_URL}/inventory-adjustment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenantId: user?.tenantId,
          ingredientId: adjustIngredient.ingredientId,
          uomId: adjustIngredient.batches[0]?.uom_id,
          realQuantity,
          reason: adjustReason,
          notes: "Ajustare manuală din pagina Stocuri.",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setAdjustError(
          data.error || data.details || "Nu s-a putut ajusta stocul."
        );
        return;
      }

      setAdjustIngredient(null);
      setAdjustQuantity("");
      setAdjustReason("Inventar fizic");
      await loadStock();
    } catch (error) {
      console.error("Eroare ajustare stoc:", error);
      setAdjustError("A apărut o eroare la ajustarea stocului.");
    } finally {
      setAdjustSaving(false);
    }
  }

  const filteredBatches = useMemo(() => {
    return stockItems.filter((item) => {
      const normalizedSearch = normalizeText(search);

      const matchesSearch =
        normalizedSearch === "" ||
        normalizeText(item.ingredient_name).includes(normalizedSearch) ||
        normalizeText(item.batch_code).includes(normalizedSearch) ||
        normalizeText(item.supplier_name).includes(normalizedSearch);

      const matchesLocation =
        locationFilter === "ALL" ? true : item.location === locationFilter;

      const matchesExpiry =
        expiryFilter === "ALL" ? true : item.expiry_status === expiryFilter;

      const matchesOpened = openedOnly ? item.is_opened === true : true;

      return matchesSearch && matchesLocation && matchesExpiry && matchesOpened;
    });
  }, [stockItems, search, locationFilter, expiryFilter, openedOnly]);

  const ingredientCards = useMemo(() => {
    const grouped = {};

    filteredBatches.forEach((batch) => {
      const key = batch.ingredient_id;

      if (!grouped[key]) {
        grouped[key] = {
          ingredientId: batch.ingredient_id,
          ingredientName: batch.ingredient_name,
          categoryName: batch.category_name,
          imageUrl: batch.image_url,
          uomCode: batch.uom_code,
          totalQuantity: 0,
          batches: [],
          locations: new Set(),
          nearestExpiryDate: null,
          generalStatus: "OK",
        };
      }

      grouped[key].batches.push(batch);
      grouped[key].totalQuantity += Number(batch.quantity || 0);

      if (batch.location) {
        grouped[key].locations.add(getLocationLabel(batch.location));
      }

      if (batch.expiry_date) {
        const currentDate = new Date(batch.expiry_date);

        if (
          !grouped[key].nearestExpiryDate ||
          currentDate < new Date(grouped[key].nearestExpiryDate)
        ) {
          grouped[key].nearestExpiryDate = batch.expiry_date;
        }
      }
    });

    return Object.values(grouped)
      .map((ingredient) => {
        const hasExpired = ingredient.batches.some(
          (batch) => batch.expiry_status === "Expirat"
        );

        const hasExpiringSoon = ingredient.batches.some(
          (batch) =>
            batch.days_until_expiry !== null &&
            batch.days_until_expiry !== undefined &&
            Number(batch.days_until_expiry) >= 0 &&
            Number(batch.days_until_expiry) <= EXPIRING_SOON_DAYS
        );

        return {
          ...ingredient,
          generalStatus: hasExpired || hasExpiringSoon ? "Atenție" : "OK",
          locations: Array.from(ingredient.locations),
          batches: ingredient.batches.sort((a, b) => {
            if (!a.expiry_date) return 1;
            if (!b.expiry_date) return -1;
            return new Date(a.expiry_date) - new Date(b.expiry_date);
          }),
        };
      })
      .sort((a, b) => a.ingredientName.localeCompare(b.ingredientName));
  }, [filteredBatches]);

  const stats = useMemo(() => {
    const distinctIngredients = new Set(
      stockItems.map((item) => item.ingredient_id)
    );

    return {
      ingredients: distinctIngredients.size,
      batches: stockItems.length,
      expired: stockItems.filter((item) => item.expiry_status === "Expirat")
        .length,
      expiringSoon: stockItems.filter((item) => {
        return (
          item.days_until_expiry !== null &&
          item.days_until_expiry !== undefined &&
          Number(item.days_until_expiry) >= 0 &&
          Number(item.days_until_expiry) <= EXPIRING_SOON_DAYS
        );
      }).length,
    };
  }, [stockItems]);

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function getFullImageUrl(imageUrl) {
    if (!imageUrl) return null;
    if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
      return imageUrl;
    }
    return `${API_BASE_URL}${imageUrl}`;
  }

  function getLocationLabel(location) {
    if (location === "fridge") return "Frigider";
    if (location === "freezer") return "Congelator";
    if (location === "pantry") return "Cămară";
    return location || "—";
  }

  function formatDate(dateValue) {
    if (!dateValue) return "—";

    return new Date(dateValue).toLocaleDateString("ro-RO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  function formatQuantity(value) {
    if (value === null || value === undefined) return "0";

    return Number(value).toLocaleString("ro-RO", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });
  }

  function getStatusColor(status) {
    if (status === "Atenție") return "#f59e0b";
    return "#22c55e";
  }

  function getBatchStatusColor(status) {
    if (status === "Expirat") return "#ef4444";
    if (status === "Expiră curând") return "#f59e0b";
    if (status === "Fără expirare") return "#64748b";
    return "#22c55e";
  }

  function getNearestExpiryText(ingredient) {
    if (!ingredient.nearestExpiryDate) return "Fără dată de expirare";
    return formatDate(ingredient.nearestExpiryDate);
  }

  return (
    <div style={styles.page}>
      <HouseholdSidebar activePage="stocks" />

      <main style={styles.content}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Stocuri ingrediente</h1>
            <p style={styles.subtitle}>
              Gestionează ingredientele disponibile, batch-urile și expirările.
            </p>
          </div>

          <button style={styles.addButton} onClick={openAddModal}>
            + Adaugă în stoc
          </button>
        </div>

        <div style={styles.scrollArea}>
          <div style={styles.statsGrid}>
            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.ingredients}</div>
              <div style={styles.statLabel}>Ingrediente distincte</div>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.batches}</div>
              <div style={styles.statLabel}>Batch-uri active</div>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.expired}</div>
              <div style={styles.statLabel}>Batch-uri expirate</div>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.expiringSoon}</div>
              <div style={styles.statLabel}>
                Expiră în {EXPIRING_SOON_DAYS} zile
              </div>
            </div>
          </div>

          <div style={styles.filters}>
            <input
              type="text"
              placeholder="Caută ingredient, batch sau furnizor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.searchInput}
            />

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              style={styles.select}
            >
              <option value="ALL">Toate locațiile</option>
              <option value="fridge">Frigider</option>
              <option value="freezer">Congelator</option>
              <option value="pantry">Cămară</option>
            </select>

            <select
              value={expiryFilter}
              onChange={(e) => setExpiryFilter(e.target.value)}
              style={styles.select}
            >
              <option value="ALL">Toate statusurile</option>
              <option value="OK">OK</option>
              <option value="Expiră curând">Expiră curând</option>
              <option value="Expirat">Expirat</option>
              <option value="Fără expirare">Fără expirare</option>
            </select>

            <label style={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={openedOnly}
                onChange={(e) => setOpenedOnly(e.target.checked)}
              />
              Doar deschise
            </label>
          </div>

          {loading ? (
            <div style={styles.loading}>Se încarcă stocurile...</div>
          ) : ingredientCards.length === 0 ? (
            <div style={styles.empty}>Nu există ingrediente în stoc.</div>
          ) : (
            <div style={styles.grid}>
              {ingredientCards.map((ingredient) => {
                const imageUrl = getFullImageUrl(ingredient.imageUrl);

                return (
                  <div key={ingredient.ingredientId} style={styles.card}>
                    <div style={styles.cardContent}>
                      <div style={styles.titleLine}>
                        <h3 style={styles.cardTitle}>
                          {ingredient.ingredientName}
                        </h3>

                        <span style={styles.dot}>•</span>

                        <span style={styles.locationText}>
                          {ingredient.locations.length > 0
                            ? `în ${ingredient.locations.join(", ")}`
                            : "fără locație"}
                        </span>
                      </div>

                      <div style={styles.category}>
                        {ingredient.categoryName || "Fără categorie"}
                      </div>

                      <div style={styles.infoLine}>
                        <span style={styles.infoLabel}>Număr batch-uri:</span>
                        <strong>{ingredient.batches.length}</strong>
                      </div>

                      <div style={styles.expiryLine}>
                        <span style={styles.infoLabel}>
                          Prima dată de expirare:
                        </span>
                        <strong>{getNearestExpiryText(ingredient)}</strong>
                      </div>
                    </div>

                    <div style={styles.cardSide}>
                      <div
                        style={{
                          ...styles.statusBadge,
                          background: getStatusColor(ingredient.generalStatus),
                        }}
                      >
                        {ingredient.generalStatus}
                      </div>

                      <div
                        style={styles.imageBox}
                        onClick={() => imageUrl && setZoomImage(imageUrl)}
                        title="Click pentru mărire"
                      >
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={ingredient.ingredientName}
                            style={styles.ingredientImage}
                          />
                        ) : (
                          <div style={styles.imagePlaceholder}>
                            {ingredient.ingredientName?.charAt(0) || "?"}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={styles.cardActions}>
                      <button
                        style={styles.detailsButton}
                        onClick={() => setSelectedIngredient(ingredient)}
                      >
                        + Detalii
                      </button>

                      <button
                        style={styles.adjustButton}
                        onClick={() => openAdjustModal(ingredient)}
                      >
                        Ajustează stoc
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {selectedIngredient && (
        <div style={styles.modalOverlay}>
          <div style={styles.detailsModal}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>
                  Detalii batch-uri: {selectedIngredient.ingredientName}
                </h2>
                <p style={styles.modalSubtitle}>
                  {selectedIngredient.batches.length} batch-uri active ·{" "}
                  {formatQuantity(selectedIngredient.totalQuantity)}{" "}
                  {selectedIngredient.uomCode}
                </p>
              </div>

              <button
                style={styles.closeButton}
                onClick={() => setSelectedIngredient(null)}
              >
                ×
              </button>
            </div>

            <div style={styles.detailsTable}>
              <div style={styles.detailsHeader}>
                <span>Batch</span>
                <span>Cantitate</span>
                <span>Expirare</span>
                <span>Status</span>
                <span>Acțiune</span>
              </div>

              {selectedIngredient.batches.map((batch) => (
                <div key={batch.batch_id} style={styles.detailsRow}>
                  <div>
                    <strong>{batch.batch_code || "Fără cod"}</strong>
                    <small style={styles.batchMeta}>
                      {getLocationLabel(batch.location)}
                    </small>
                  </div>

                  <div>
                    {formatQuantity(batch.quantity)} {batch.uom_code}
                  </div>

                  <div>{formatDate(batch.expiry_date)}</div>

                  <div
                    style={{
                      ...styles.batchStatus,
                      color: getBatchStatusColor(batch.expiry_status),
                    }}
                  >
                    {batch.expiry_status}
                  </div>

                  <div>
                    {batch.expiry_status === "Expirat" ? (
                      <button
                        style={styles.wasteButton}
                        onClick={() => requestRegisterWaste(batch)}
                        disabled={wasteLoadingId === batch.batch_id}
                      >
                        {wasteLoadingId === batch.batch_id
                          ? "Se procesează..."
                          : "Elimină stoc"}
                      </button>
                    ) : batch.expiry_status === "Expiră curând" ? (
                      <button
                        style={styles.useSoonButton}
                        onClick={() => handleUseSoon(batch)}
                      >
                        Gătește și salvează
                      </button>
                    ) : (
                      <span style={styles.noAction}>—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>Adaugă în stoc</h2>
                <p style={styles.modalSubtitle}>
                  Înregistrează un nou batch pentru un ingredient existent.
                </p>
              </div>

              <button style={styles.closeButton} onClick={closeAddModal}>
                ×
              </button>
            </div>

            <form onSubmit={handleAddStock} style={styles.form}>
              <div style={styles.formGrid}>
                <label style={styles.formField}>
                  Ingredient *
                  <select
                    name="ingredientId"
                    value={form.ingredientId}
                    onChange={handleFormChange}
                    style={styles.input}
                  >
                    <option value="">Alege ingredient</option>
                    {ingredients.map((ingredient) => (
                      <option key={ingredient.id} value={ingredient.id}>
                        {ingredient.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={styles.formField}>
                  Cantitate *
                  <input
                    name="quantity"
                    type="text"
                    value={form.quantity}
                    onChange={handleFormChange}
                    placeholder="ex: 1,5"
                    style={styles.input}
                  />
                </label>

                <label style={styles.formField}>
                  UM *
                  <select
                    name="uomId"
                    value={form.uomId}
                    onChange={handleFormChange}
                    style={styles.input}
                  >
                    <option value="">Alege UM</option>
                    {uoms.map((uom) => (
                      <option key={uom.id} value={uom.id}>
                        {uom.code} - {uom.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={styles.formField}>
                  Locație
                  <select
                    name="location"
                    value={form.location}
                    onChange={handleFormChange}
                    style={styles.input}
                  >
                    <option value="fridge">Frigider</option>
                    <option value="freezer">Congelator</option>
                    <option value="pantry">Cămară</option>
                  </select>
                </label>

                <label style={styles.formField}>
                  Data cumpărării
                  <input
                    name="purchaseDate"
                    type="date"
                    value={form.purchaseDate}
                    onChange={handleFormChange}
                    style={styles.input}
                  />
                </label>

                <label style={styles.formField}>
                  Preț unitar
                  <input
                    name="unitPrice"
                    type="text"
                    value={form.unitPrice}
                    onChange={handleFormChange}
                    placeholder="ex: 10,99"
                    style={styles.input}
                  />
                </label>

                <label style={styles.formField}>
                  Cod batch
                  <input
                    name="batchCode"
                    type="text"
                    value={form.batchCode}
                    onChange={handleFormChange}
                    placeholder="opțional"
                    style={styles.input}
                  />
                </label>

                <label style={styles.formField}>
                  Furnizor
                  <input
                    name="supplierName"
                    type="text"
                    value={form.supplierName}
                    onChange={handleFormChange}
                    placeholder="ex: Lidl"
                    style={styles.input}
                  />
                </label>
              </div>

              <label style={styles.checkboxField}>
                <input
                  name="isOpened"
                  type="checkbox"
                  checked={form.isOpened}
                  onChange={handleFormChange}
                />
                Produs deschis
              </label>

              <label style={styles.formField}>
                Notițe
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleFormChange}
                  placeholder="Observații opționale"
                  style={styles.textarea}
                />
              </label>

              {formError && <div style={styles.formError}>{formError}</div>}

              <div style={styles.modalActions}>
                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={closeAddModal}
                >
                  Anulează
                </button>

                <button type="submit" style={styles.saveButton} disabled={saving}>
                  {saving ? "Se salvează..." : "Salvează în stoc"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {adjustIngredient && (
        <div style={styles.modalOverlay}>
          <div style={styles.adjustModal}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>Ajustează stoc</h2>
                <p style={styles.modalSubtitle}>
                  {adjustIngredient.ingredientName}
                </p>
              </div>

              <button style={styles.closeButton} onClick={closeAdjustModal}>
                ×
              </button>
            </div>

            <form onSubmit={handleAdjustStock} style={styles.form}>
              <div style={styles.adjustCurrentBox}>
                <span>Stoc actual în aplicație</span>
                <strong>
                  {formatQuantity(adjustIngredient.totalQuantity)}{" "}
                  {adjustIngredient.uomCode}
                </strong>
              </div>

              <label style={styles.formField}>
                Stoc real numărat *
                <input
                  type="text"
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(e.target.value)}
                  placeholder="ex: 2,5"
                  style={styles.input}
                />
              </label>

              <label style={styles.formField}>
                Motiv ajustare
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  style={styles.input}
                >
                  <option value="Inventar fizic">Inventar fizic</option>
                  <option value="Consum neînregistrat">
                    Consum neînregistrat
                  </option>
                  <option value="Eroare introducere">Eroare introducere</option>
                  <option value="Stoc găsit în plus">
                    Stoc găsit în plus
                  </option>
                  <option value="Alt motiv">Alt motiv</option>
                </select>
              </label>

              <div style={styles.adjustInfoBox}>
                <strong>Regulă ajustare:</strong>
                <span>
                  Dacă stocul real este mai mic, aplicația scade automat din
                  batch-urile deschise sau cele mai vechi. Dacă este mai mare,
                  creează un batch nou de ajustare.
                </span>
              </div>

              {adjustError && <div style={styles.formError}>{adjustError}</div>}

              <div style={styles.modalActions}>
                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={closeAdjustModal}
                  disabled={adjustSaving}
                >
                  Anulează
                </button>

                <button
                  type="submit"
                  style={styles.saveButton}
                  disabled={adjustSaving}
                >
                  {adjustSaving ? "Se ajustează..." : "Salvează ajustarea"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {wasteConfirmBatch && (
        <div style={styles.modalOverlay}>
          <div style={styles.confirmModal}>
            <div style={styles.warningIcon}>!</div>

            <h2 style={styles.confirmTitle}>Eliminare batch expirat</h2>

            <p style={styles.confirmText}>
              Acest batch va fi eliminat din stocul activ și va fi înregistrat
              automat la pierderi.
            </p>

            <div style={styles.confirmBox}>
              <strong>{wasteConfirmBatch.ingredient_name}</strong>
              <span>
                {formatQuantity(wasteConfirmBatch.quantity)}{" "}
                {wasteConfirmBatch.uom_code}
              </span>
              <span>
                Expirat la: {formatDate(wasteConfirmBatch.expiry_date)}
              </span>
            </div>

            <p style={styles.confirmWarning}>
              Operația nu poate fi anulată automat.
            </p>

            <div style={styles.confirmActions}>
              <button
                style={styles.cancelButton}
                onClick={() => setWasteConfirmBatch(null)}
                disabled={wasteLoadingId === wasteConfirmBatch.batch_id}
              >
                Anulează
              </button>

              <button
                style={styles.confirmDeleteButton}
                onClick={confirmRegisterWaste}
                disabled={wasteLoadingId === wasteConfirmBatch.batch_id}
              >
                {wasteLoadingId === wasteConfirmBatch.batch_id
                  ? "Se elimină..."
                  : "Elimină stoc"}
              </button>
            </div>
          </div>
        </div>
      )}

      {zoomImage && (
        <div style={styles.imageZoomOverlay} onClick={() => setZoomImage(null)}>
          <img
            src={zoomImage}
            alt="Ingredient mărit"
            style={styles.zoomedImage}
          />
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    display: "flex",
    height: "100vh",
    overflow: "hidden",
    background: "#f5f7fb",
  },

  content: {
    flex: 1,
    height: "100vh",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },

  header: {
    flexShrink: 0,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "34px 34px 20px",
    background: "#f5f7fb",
    zIndex: 20,
  },

  scrollArea: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    padding: "0 34px 34px",
  },

  title: {
    margin: 0,
    fontSize: "38px",
    fontWeight: "900",
    color: "#0f172a",
  },

  subtitle: {
    marginTop: "8px",
    color: "#64748b",
    fontSize: "16px",
  },

  addButton: {
    border: "none",
    background: "linear-gradient(135deg,#10b981,#059669)",
    color: "white",
    padding: "14px 22px",
    borderRadius: "16px",
    fontWeight: "800",
    cursor: "pointer",
    fontSize: "15px",
    boxShadow: "0 10px 25px rgba(16,185,129,0.25)",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
    gap: "18px",
    marginBottom: "24px",
  },

  statCard: {
    background: "white",
    borderRadius: "24px",
    padding: "24px",
    boxShadow: "0 10px 25px rgba(15,23,42,0.05)",
  },

  statValue: {
    fontSize: "34px",
    fontWeight: "900",
    color: "#0f172a",
  },

  statLabel: {
    marginTop: "8px",
    color: "#64748b",
    fontWeight: "700",
  },

  filters: {
    display: "flex",
    gap: "14px",
    flexWrap: "wrap",
    marginBottom: "28px",
  },

  searchInput: {
    flex: 1,
    minWidth: "260px",
    padding: "14px 18px",
    borderRadius: "16px",
    border: "1px solid #dbe4ee",
    fontSize: "15px",
    background: "white",
  },

  select: {
    padding: "14px 16px",
    borderRadius: "16px",
    border: "1px solid #dbe4ee",
    background: "white",
    fontSize: "15px",
  },

  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontWeight: "700",
    color: "#334155",
  },

  loading: {
    background: "white",
    padding: "40px",
    borderRadius: "24px",
    textAlign: "center",
    fontWeight: "700",
    color: "#64748b",
  },

  empty: {
    background: "white",
    padding: "40px",
    borderRadius: "24px",
    textAlign: "center",
    fontWeight: "700",
    color: "#64748b",
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill,minmax(410px,490px))",
    gap: "20px",
    paddingBottom: "34px",
  },

  card: {
    width: "100%",
    maxWidth: "490px",
    background: "white",
    borderRadius: "26px",
    padding: "18px",
    boxShadow: "0 12px 30px rgba(15,23,42,0.06)",
    display: "grid",
    gridTemplateColumns: "1fr 110px",
    gridTemplateRows: "1fr auto",
    gap: "14px 16px",
    alignItems: "stretch",
  },

  cardContent: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    minWidth: 0,
  },

  cardSide: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "12px",
  },

  cardActions: {
    gridColumn: "1 / 3",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    paddingTop: "2px",
  },

  titleLine: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },

  cardTitle: {
    margin: 0,
    fontSize: "24px",
    fontWeight: "900",
    color: "#0f172a",
  },

  dot: {
    color: "#94a3b8",
    fontWeight: "900",
  },

  locationText: {
    fontSize: "13px",
    fontWeight: "900",
    color: "#334155",
  },

  category: {
    color: "#64748b",
    fontWeight: "700",
    fontSize: "14px",
  },

  infoLine: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    flexWrap: "wrap",
    fontSize: "14px",
    color: "#0f172a",
    fontWeight: "700",
  },

  expiryLine: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    flexWrap: "wrap",
    fontSize: "13px",
    color: "#334155",
    fontWeight: "700",
  },

  infoLabel: {
    fontSize: "12px",
    color: "#94a3b8",
    fontWeight: "800",
    textTransform: "uppercase",
  },

  detailsButton: {
    border: "1px solid #dbe4ee",
    background: "white",
    color: "#334155",
    padding: "9px 14px",
    borderRadius: "13px",
    fontWeight: "900",
    cursor: "pointer",
    fontSize: "13px",
    whiteSpace: "nowrap",
  },

  statusBadge: {
    color: "white",
    padding: "6px 11px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: "900",
    minWidth: "46px",
    textAlign: "center",
  },

  imageBox: {
    width: "72px",
    height: "72px",
    borderRadius: "18px",
    overflow: "hidden",
    background: "#f1f5f9",
    boxShadow: "0 6px 18px rgba(15,23,42,0.08)",
    cursor: "zoom-in",
  },

  ingredientImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  imagePlaceholder: {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg,#d1fae5,#a7f3d0)",
    color: "#047857",
    fontSize: "28px",
    fontWeight: "900",
  },

  adjustButton: {
    border: "none",
    background: "#10b981",
    color: "white",
    padding: "11px 15px",
    borderRadius: "14px",
    fontWeight: "900",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },

  imageZoomOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.72)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 300,
    cursor: "zoom-out",
    padding: "24px",
  },

  zoomedImage: {
    maxWidth: "80vw",
    maxHeight: "80vh",
    borderRadius: "24px",
    boxShadow: "0 30px 80px rgba(0,0,0,0.35)",
    objectFit: "contain",
    background: "white",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
    padding: "24px",
  },

  modal: {
    width: "min(900px, 100%)",
    maxHeight: "92vh",
    overflowY: "auto",
    background: "white",
    borderRadius: "28px",
    padding: "26px",
    boxShadow: "0 30px 80px rgba(0,0,0,0.25)",
  },

  adjustModal: {
    width: "min(560px, 100%)",
    background: "white",
    borderRadius: "28px",
    padding: "26px",
    boxShadow: "0 30px 80px rgba(0,0,0,0.25)",
  },

  adjustCurrentBox: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    padding: "16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    color: "#334155",
    fontWeight: "900",
  },

  adjustInfoBox: {
    background: "#ecfdf5",
    border: "1px solid #bbf7d0",
    borderRadius: "18px",
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    color: "#166534",
    fontWeight: "700",
    lineHeight: 1.45,
  },

  detailsModal: {
    width: "min(1100px, 100%)",
    maxHeight: "92vh",
    overflowY: "auto",
    background: "white",
    borderRadius: "28px",
    padding: "26px",
    boxShadow: "0 30px 80px rgba(0,0,0,0.25)",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "18px",
    marginBottom: "22px",
  },

  modalTitle: {
    margin: 0,
    fontSize: "30px",
    fontWeight: "900",
    color: "#0f172a",
  },

  modalSubtitle: {
    marginTop: "6px",
    color: "#64748b",
    fontWeight: "700",
  },

  closeButton: {
    width: "42px",
    height: "42px",
    borderRadius: "14px",
    border: "1px solid #dbe4ee",
    background: "white",
    cursor: "pointer",
    fontSize: "28px",
    lineHeight: "36px",
    fontWeight: "800",
    color: "#334155",
  },

  detailsTable: {
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    overflow: "hidden",
  },

  detailsHeader: {
    display: "grid",
    gridTemplateColumns: "1.4fr 0.8fr 0.8fr 0.8fr 1fr",
    gap: "14px",
    padding: "14px 16px",
    background: "#eef2f7",
    color: "#64748b",
    fontSize: "12px",
    fontWeight: "900",
    textTransform: "uppercase",
  },

  detailsRow: {
    display: "grid",
    gridTemplateColumns: "1.4fr 0.8fr 0.8fr 0.8fr 1fr",
    gap: "14px",
    alignItems: "center",
    padding: "15px 16px",
    borderTop: "1px solid #e2e8f0",
  },

  batchMeta: {
    display: "block",
    color: "#64748b",
    fontSize: "12px",
    fontWeight: "700",
    marginTop: "4px",
  },

  batchStatus: {
    fontWeight: "900",
    fontSize: "13px",
  },

  wasteButton: {
    border: "none",
    background: "#ef4444",
    color: "white",
    padding: "10px 13px",
    borderRadius: "12px",
    fontWeight: "900",
    cursor: "pointer",
  },

  useSoonButton: {
    border: "none",
    background: "#f59e0b",
    color: "white",
    padding: "10px 13px",
    borderRadius: "12px",
    fontWeight: "900",
    cursor: "pointer",
  },

  noAction: {
    color: "#94a3b8",
    fontWeight: "900",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "16px",
  },

  formField: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    fontSize: "13px",
    fontWeight: "900",
    color: "#334155",
  },

  input: {
    width: "100%",
    padding: "13px 14px",
    borderRadius: "14px",
    border: "1px solid #dbe4ee",
    fontSize: "15px",
    background: "white",
  },

  textarea: {
    width: "100%",
    minHeight: "90px",
    padding: "13px 14px",
    borderRadius: "14px",
    border: "1px solid #dbe4ee",
    fontSize: "15px",
    resize: "vertical",
  },

  checkboxField: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontWeight: "800",
    color: "#334155",
  },

  formError: {
    padding: "12px 14px",
    borderRadius: "14px",
    background: "#fee2e2",
    color: "#991b1b",
    fontWeight: "800",
  },

  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "12px",
    marginTop: "6px",
  },

  cancelButton: {
    border: "1px solid #dbe4ee",
    background: "white",
    color: "#334155",
    padding: "13px 20px",
    borderRadius: "14px",
    fontWeight: "900",
    cursor: "pointer",
  },

  saveButton: {
    border: "none",
    background: "linear-gradient(135deg,#10b981,#059669)",
    color: "white",
    padding: "13px 22px",
    borderRadius: "14px",
    fontWeight: "900",
    cursor: "pointer",
  },

  confirmModal: {
    width: "min(480px, 100%)",
    background: "white",
    borderRadius: "28px",
    padding: "30px",
    boxShadow: "0 30px 80px rgba(0,0,0,0.25)",
    textAlign: "center",
  },

  warningIcon: {
    width: "58px",
    height: "58px",
    borderRadius: "50%",
    background: "#fee2e2",
    color: "#dc2626",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "32px",
    fontWeight: "900",
    margin: "0 auto 18px",
  },

  confirmTitle: {
    margin: 0,
    fontSize: "28px",
    fontWeight: "900",
    color: "#0f172a",
  },

  confirmText: {
    marginTop: "12px",
    color: "#64748b",
    fontWeight: "700",
    lineHeight: 1.5,
  },

  confirmBox: {
    marginTop: "20px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#334155",
    fontWeight: "800",
  },

  confirmWarning: {
    marginTop: "16px",
    color: "#991b1b",
    fontWeight: "800",
    fontSize: "13px",
  },

  confirmActions: {
    display: "flex",
    justifyContent: "center",
    gap: "12px",
    marginTop: "24px",
  },

  confirmDeleteButton: {
    border: "none",
    background: "#ef4444",
    color: "white",
    padding: "13px 20px",
    borderRadius: "14px",
    fontWeight: "900",
    cursor: "pointer",
  },
};