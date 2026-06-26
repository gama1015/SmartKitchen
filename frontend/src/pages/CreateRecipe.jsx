import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import HouseholdSidebar from "../components/HouseholdSidebar";

const API_BASE_URL = "http://localhost:5000";

export default function CreateRecipe() {
  const navigate = useNavigate();

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  const [ingredients, setIngredients] = useState([]);
  const [ingredientCategories, setIngredientCategories] = useState([]);
  const [uomList, setUomList] = useState([]);
  const [tags, setTags] = useState([]);

  const [recipeName, setRecipeName] = useState("");
  const [description, setDescription] = useState("");
  const [prepTime, setPrepTime] = useState(10);
  const [cookTime, setCookTime] = useState(10);
  const [servings, setServings] = useState(2);
  const [difficulty, setDifficulty] = useState(1);
  const [selectedTagCodes, setSelectedTagCodes] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");

  const [imagePreview, setImagePreview] = useState("");
  const [imageFile, setImageFile] = useState(null);

  const [recipeIngredients, setRecipeIngredients] = useState([
    { ingredient_id: "", qty: "", uom_id: "" },
  ]);

  const [recipeSteps, setRecipeSteps] = useState([{ instruction: "" }]);

  const [newIngredientModalOpen, setNewIngredientModalOpen] = useState(false);
  const [activeIngredientRowIndex, setActiveIngredientRowIndex] = useState(0);

  const emptyNewIngredient = {
    name: "",
    categoryId: "",
    defaultUomId: "",
    isPurchasable: true,
    purchaseUomId: "",
    preferredPackageQty: "",
    preferredPackageLabel: "",
    lastPrice: "",
    currency: "RON",
    defaultShelfLifeDays: "",
    customShelfLifeDays: "",
  };

  const [newIngredient, setNewIngredient] = useState(emptyNewIngredient);
  const [newIngredientImageFile, setNewIngredientImageFile] = useState(null);
  const [newIngredientImagePreview, setNewIngredientImagePreview] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [ingredientsRes, categoriesRes, uomRes, tagsRes] =
        await Promise.all([
          fetch(`${API_BASE_URL}/ingredients`),
          fetch(`${API_BASE_URL}/ingredient-categories`),
          fetch(`${API_BASE_URL}/uom`),
          fetch(`${API_BASE_URL}/tags`),
        ]);

      setIngredients(await ingredientsRes.json());
      setIngredientCategories(await categoriesRes.json());
      setUomList(await uomRes.json());
      setTags(await tagsRes.json());
    } catch (error) {
      alert("Nu s-au putut încărca datele necesare pentru formular.");
    }
  }

  const tagGroups = useMemo(() => {
    const visibleTypes = [
      "MEAL_TIME",
      "MEAL_STYLE",
      "DISH_TYPE",
      "MENU_ROLE",
      "DIET",
      "PROTEIN_TYPE",
      "CUISINE",
      "METHOD",
      "OCCASION",
      "SEASON",
    ];

    return visibleTypes
      .map((type) => ({
        type,
        title: getTagGroupTitle(type),
        items: tags.filter((tag) => tag.type === type),
      }))
      .filter((group) => group.items.length > 0);
  }, [tags]);

  function getTagGroupTitle(type) {
    const titles = {
      MEAL_TIME: "Moment masă",
      MEAL_STYLE: "Stil masă",
      DISH_TYPE: "Tip preparat",
      MENU_ROLE: "Rol în meniu",
      DIET: "Dietă / preferințe",
      PROTEIN_TYPE: "Proteină principală",
      CUISINE: "Bucătărie",
      METHOD: "Metodă preparare",
      OCCASION: "Ocazie",
      SEASON: "Sezon",
    };

    return titles[type] || type;
  }

  function toggleTag(code) {
    setSelectedTagCodes((prev) =>
      prev.includes(code)
        ? prev.filter((item) => item !== code)
        : [...prev, code]
    );
  }

  function hasSelectedMealTime() {
    return tags.some(
      (tag) => tag.type === "MEAL_TIME" && selectedTagCodes.includes(tag.code)
    );
  }

  function handleImageChange(e) {
    const file = e.target.files[0];

    if (!file) return;

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleNewIngredientImageChange(e) {
    const file = e.target.files[0];

    if (!file) return;

    setNewIngredientImageFile(file);
    setNewIngredientImagePreview(URL.createObjectURL(file));
  }

  function addIngredient() {
    setRecipeIngredients([
      ...recipeIngredients,
      { ingredient_id: "", qty: "", uom_id: "" },
    ]);
  }

  function updateIngredient(index, field, value) {
    const updated = [...recipeIngredients];
    updated[index][field] = value;
    setRecipeIngredients(updated);
  }

  function removeIngredient(index) {
    setRecipeIngredients(recipeIngredients.filter((_, i) => i !== index));
  }

  function addStep() {
    setRecipeSteps([...recipeSteps, { instruction: "" }]);
  }

  function updateStep(index, value) {
    const updated = [...recipeSteps];
    updated[index].instruction = value;
    setRecipeSteps(updated);
  }

  function removeStep(index) {
    setRecipeSteps(recipeSteps.filter((_, i) => i !== index));
  }

  function openNewIngredientModal(rowIndex = 0) {
    setActiveIngredientRowIndex(rowIndex);
    setNewIngredientModalOpen(true);
  }

  function closeNewIngredientModal() {
    setNewIngredientModalOpen(false);
    setNewIngredient(emptyNewIngredient);
    setNewIngredientImageFile(null);
    setNewIngredientImagePreview("");
  }

  function updateNewIngredient(field, value) {
    setNewIngredient((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  async function handleCreateIngredient() {
    if (!user?.tenantId) {
      alert("Nu am găsit tenantul utilizatorului autentificat.");
      return;
    }

    if (!newIngredient.name.trim()) {
      alert("Completează numele ingredientului.");
      return;
    }

    if (!newIngredient.defaultUomId) {
      alert("Selectează unitatea de măsură implicită.");
      return;
    }

    try {
      const formData = new FormData();

      formData.append("tenantId", user.tenantId);
      formData.append("name", newIngredient.name.trim());
      formData.append("categoryId", newIngredient.categoryId || "");
      formData.append("defaultUomId", newIngredient.defaultUomId);
      formData.append("isPurchasable", String(newIngredient.isPurchasable));
      formData.append("purchaseUomId", newIngredient.purchaseUomId || "");
      formData.append("lastPrice", newIngredient.lastPrice || "");
      formData.append("currency", newIngredient.currency || "RON");
      formData.append(
        "preferredPackageQty",
        newIngredient.preferredPackageQty || ""
      );
      formData.append(
        "preferredPackageLabel",
        newIngredient.preferredPackageLabel || ""
      );
      formData.append(
        "defaultShelfLifeDays",
        newIngredient.defaultShelfLifeDays || ""
      );
      formData.append(
        "customShelfLifeDays",
        newIngredient.customShelfLifeDays || ""
      );

      if (newIngredientImageFile) {
        formData.append("image", newIngredientImageFile);
      }

      const response = await fetch(`${API_BASE_URL}/ingredients`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Nu s-a putut salva ingredientul.");
      }

      const createdIngredient = data.ingredient;

      setIngredients((prev) => {
        const exists = prev.some((item) => item.id === createdIngredient.id);

        if (exists) {
          return prev.map((item) =>
            item.id === createdIngredient.id ? createdIngredient : item
          );
        }

        return [...prev, createdIngredient].sort((a, b) =>
          a.name.localeCompare(b.name, "ro")
        );
      });

      updateIngredient(
        activeIngredientRowIndex,
        "ingredient_id",
        createdIngredient.id
      );

      closeNewIngredientModal();
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleSaveRecipe() {
    if (!recipeName.trim()) {
      alert("Completează numele rețetei.");
      return;
    }

    if (!hasSelectedMealTime()) {
      alert("Selectează cel puțin un moment al mesei.");
      return;
    }

    const validIngredients = recipeIngredients
      .filter((item) => item.ingredient_id && item.qty && item.uom_id)
      .map((item) => ({
        ingredient_id: item.ingredient_id,
        quantity: Number(item.qty),
        uom_id: item.uom_id,
      }));

    if (validIngredients.length === 0) {
      alert("Adaugă cel puțin un ingredient complet.");
      return;
    }

    const validSteps = recipeSteps
      .map((step) => step.instruction.trim())
      .filter((step) => step !== "");

    if (validSteps.length === 0) {
      alert("Adaugă cel puțin un pas de preparare.");
      return;
    }

    const formData = new FormData();

    formData.append("name", recipeName.trim());
    formData.append("description", description.trim());
    formData.append("originCountry", "");
    formData.append("prepTime", Number(prepTime));
    formData.append("cookTime", Number(cookTime));
    formData.append("servings", Number(servings));
    formData.append("difficulty", Number(difficulty));
    formData.append("categories", JSON.stringify(selectedTagCodes));
    formData.append("tagCodes", JSON.stringify(selectedTagCodes));
    formData.append("ingredients", JSON.stringify(validIngredients));
    formData.append("steps", JSON.stringify(validSteps));

    if (imageFile) {
      formData.append("image", imageFile);
    }

    try {
      const response = await fetch(`${API_BASE_URL}/recipes`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Nu s-a putut salva rețeta.");
      }

      setSuccessMessage(
        "Rețeta a fost salvată cu succes! Vei fi redirecționat către pagina de rețete."
      );

      setTimeout(() => {
        navigate("/recipes");
      }, 1500);
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <div style={styles.page}>
      <HouseholdSidebar activePage="recipes" />

      <main style={styles.main}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>➕ Creează rețetă</h1>
            <p style={styles.subtitle}>
              Adaugă o rețetă nouă în baza de date Smart Kitchen.
            </p>
          </div>

          <button style={styles.backButton} onClick={() => navigate("/recipes")}>
            Înapoi la rețete
          </button>
        </header>

        {successMessage && (
          <div style={styles.successBox}>✅ {successMessage}</div>
        )}

        <section style={styles.formGrid}>
          <div style={styles.card}>
            <h2 style={styles.sectionTitle}>Date generale</h2>

            <label style={styles.label}>Nume rețetă</label>
            <input
              style={styles.input}
              value={recipeName}
              onChange={(e) => setRecipeName(e.target.value)}
              placeholder="Ex: Sarmale tradiționale"
            />

            <label style={styles.label}>Descriere</label>
            <textarea
              style={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrie pe scurt rețeta..."
            />

            <div style={styles.inlineGrid}>
              <div>
                <label style={styles.label}>Timp preparare</label>
                <input
                  type="number"
                  style={styles.input}
                  value={prepTime}
                  onChange={(e) => setPrepTime(e.target.value)}
                />
              </div>

              <div>
                <label style={styles.label}>Timp gătire</label>
                <input
                  type="number"
                  style={styles.input}
                  value={cookTime}
                  onChange={(e) => setCookTime(e.target.value)}
                />
              </div>

              <div>
                <label style={styles.label}>Porții</label>
                <input
                  type="number"
                  style={styles.input}
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                />
              </div>
            </div>

            <div style={styles.inlineGridTwo}>
              <div>
                <label style={styles.label}>Dificultate</label>
                <select
                  style={styles.input}
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  <option value={1}>Ușor</option>
                  <option value={2}>Mediu</option>
                  <option value={4}>Greu</option>
                </select>
              </div>

              <div style={styles.infoBox}>
                <strong>Clasificare flexibilă</strong>
                <span>
                  O rețetă poate fi potrivită pentru mai multe momente ale
                  mesei.
                </span>
              </div>
            </div>
          </div>

          <div style={styles.card}>
            <h2 style={styles.sectionTitle}>Imagine rețetă</h2>

            <div style={styles.uploadBox}>
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" style={styles.preview} />
              ) : (
                <div style={styles.uploadPlaceholder}>
                  <span style={styles.uploadIcon}>📷</span>
                  <strong>Încarcă imaginea rețetei</strong>
                  <p>JPG, PNG sau WEBP</p>
                </div>
              )}
            </div>

            <input
              type="file"
              accept="image/*"
              style={styles.fileInput}
              onChange={handleImageChange}
            />

            <p style={styles.note}>
              Imaginea va fi încărcată real în backend și salvată în baza de
              date.
            </p>
          </div>
        </section>

        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <div>
              <h2 style={styles.sectionTitleNoMargin}>Clasificare rețetă</h2>
              <p style={styles.sectionDescription}>
                Selectează toate etichetele relevante. Acestea vor fi folosite
                în planul de mese și în recomandările Smart Kitchen.
              </p>
            </div>
          </div>

          <div style={styles.tagGroups}>
            {tagGroups.map((group) => (
              <div key={group.type} style={styles.tagGroup}>
                <div style={styles.tagGroupTitle}>{group.title}</div>

                <div style={styles.tagChips}>
                  {group.items.map((tag) => {
                    const selected = selectedTagCodes.includes(tag.code);

                    return (
                      <button
                        key={tag.id}
                        type="button"
                        style={{
                          ...styles.tagChip,
                          ...(selected ? styles.tagChipSelected : {}),
                        }}
                        onClick={() => toggleTag(tag.code)}
                      >
                        {selected ? "✓ " : ""}
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitleNoMargin}>Ingrediente</h2>

            <button
              style={styles.smallButton}
              onClick={() => openNewIngredientModal(activeIngredientRowIndex)}
            >
              + Ingredient nou
            </button>
          </div>

          {recipeIngredients.map((ingredient, index) => (
            <div key={index} style={styles.ingredientRow}>
              <select
                style={styles.input}
                value={ingredient.ingredient_id}
                onFocus={() => setActiveIngredientRowIndex(index)}
                onChange={(e) =>
                  updateIngredient(index, "ingredient_id", e.target.value)
                }
              >
                <option value="">Alege ingredient</option>
                {ingredients.map((ing) => (
                  <option key={ing.id} value={ing.id}>
                    {ing.name}
                  </option>
                ))}
              </select>

              <input
                type="number"
                style={styles.input}
                placeholder="Cantitate"
                value={ingredient.qty}
                onFocus={() => setActiveIngredientRowIndex(index)}
                onChange={(e) => updateIngredient(index, "qty", e.target.value)}
              />

              <select
                style={styles.input}
                value={ingredient.uom_id}
                onFocus={() => setActiveIngredientRowIndex(index)}
                onChange={(e) =>
                  updateIngredient(index, "uom_id", e.target.value)
                }
              >
                <option value="">UM</option>
                {uomList.map((uom) => (
                  <option key={uom.id} value={uom.id}>
                    {uom.code}
                  </option>
                ))}
              </select>

              <button
                style={styles.inlineNewIngredientButton}
                onClick={() => openNewIngredientModal(index)}
              >
                + Nou
              </button>

              <button
                style={styles.removeButton}
                onClick={() => removeIngredient(index)}
                disabled={recipeIngredients.length === 1}
              >
                Șterge
              </button>
            </div>
          ))}

          <button style={styles.secondarySmallButton} onClick={addIngredient}>
            + Adaugă rând ingredient
          </button>
        </section>

        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitleNoMargin}>Pași de preparare</h2>
            <button style={styles.smallButton} onClick={addStep}>
              + Adaugă pas
            </button>
          </div>

          {recipeSteps.map((step, index) => (
            <div key={index} style={styles.stepBox}>
              <label style={styles.label}>Pasul {index + 1}</label>

              <textarea
                style={styles.textarea}
                value={step.instruction}
                onChange={(e) => updateStep(index, e.target.value)}
                placeholder={`Descrie pasul ${index + 1}...`}
              />

              <button
                style={styles.removeButton}
                onClick={() => removeStep(index)}
                disabled={recipeSteps.length === 1}
              >
                Șterge pas
              </button>
            </div>
          ))}
        </section>

        <div style={styles.actions}>
          <button
            style={styles.secondaryButton}
            onClick={() => navigate("/recipes")}
          >
            Anulează
          </button>

          <button style={styles.saveButton} onClick={handleSaveRecipe}>
            Salvează rețeta
          </button>
        </div>
      </main>

      {newIngredientModalOpen && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>Ingredient nou</h2>
                <p style={styles.modalSubtitle}>
                  Creează ingredientul și setează informațiile utile pentru
                  rețete, stocuri, valabilitate și lista de cumpărături.
                </p>
              </div>

              <button
                style={styles.modalCloseButton}
                onClick={closeNewIngredientModal}
              >
                ×
              </button>
            </div>

            <div style={styles.newIngredientImageSection}>
              <div style={styles.newIngredientImageBox}>
                {newIngredientImagePreview ? (
                  <img
                    src={newIngredientImagePreview}
                    alt="Preview ingredient"
                    style={styles.newIngredientPreview}
                  />
                ) : (
                  <div style={styles.uploadPlaceholder}>
                    <span style={styles.uploadIcon}>🥕</span>
                    <strong>Imagine ingredient</strong>
                    <p>JPG, PNG sau WEBP</p>
                  </div>
                )}
              </div>

              <div>
                <label style={styles.label}>Poză ingredient</label>
                <input
                  type="file"
                  accept="image/*"
                  style={styles.fileInput}
                  onChange={handleNewIngredientImageChange}
                />
                <p style={styles.note}>
                  Poza va fi salvată în backend în folderul{" "}
                  <strong>uploads/ingredients</strong> și legată automat de
                  ingredient.
                </p>
              </div>
            </div>

            <div style={styles.modalGrid}>
              <div>
                <label style={styles.label}>Nume ingredient *</label>
                <input
                  style={styles.input}
                  value={newIngredient.name}
                  onChange={(e) => updateNewIngredient("name", e.target.value)}
                  placeholder="Ex: Zahăr"
                />
              </div>

              <div>
                <label style={styles.label}>Categorie</label>
                <select
                  style={styles.input}
                  value={newIngredient.categoryId}
                  onChange={(e) =>
                    updateNewIngredient("categoryId", e.target.value)
                  }
                >
                  <option value="">Fără categorie</option>
                  {ingredientCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.label}>UM implicită *</label>
                <select
                  style={styles.input}
                  value={newIngredient.defaultUomId}
                  onChange={(e) =>
                    updateNewIngredient("defaultUomId", e.target.value)
                  }
                >
                  <option value="">Alege UM</option>
                  {uomList.map((uom) => (
                    <option key={uom.id} value={uom.id}>
                      {uom.code}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.label}>Se poate cumpăra?</label>
                <select
                  style={styles.input}
                  value={newIngredient.isPurchasable ? "true" : "false"}
                  onChange={(e) =>
                    updateNewIngredient(
                      "isPurchasable",
                      e.target.value === "true"
                    )
                  }
                >
                  <option value="true">Da</option>
                  <option value="false">Nu</option>
                </select>
              </div>

              <div>
                <label style={styles.label}>
                  Valabilitate standard ingredient (zile)
                </label>
                <input
                  type="number"
                  style={styles.input}
                  value={newIngredient.defaultShelfLifeDays}
                  onChange={(e) =>
                    updateNewIngredient(
                      "defaultShelfLifeDays",
                      e.target.value
                    )
                  }
                  placeholder="Ex: 7"
                />
              </div>

              <div>
                <label style={styles.label}>
                  Valabilitate custom pentru familia ta
                </label>
                <input
                  type="number"
                  style={styles.input}
                  value={newIngredient.customShelfLifeDays}
                  onChange={(e) =>
                    updateNewIngredient(
                      "customShelfLifeDays",
                      e.target.value
                    )
                  }
                  placeholder="Opțional"
                />
              </div>
            </div>

            <div style={styles.modalSubsection}>
              <h3 style={styles.modalSubsectionTitle}>Informații cumpărare</h3>

              <div style={styles.modalGrid}>
                <div>
                  <label style={styles.label}>UM cumpărare</label>
                  <select
                    style={styles.input}
                    value={newIngredient.purchaseUomId}
                    onChange={(e) =>
                      updateNewIngredient("purchaseUomId", e.target.value)
                    }
                  >
                    <option value="">Alege UM</option>
                    {uomList.map((uom) => (
                      <option key={uom.id} value={uom.id}>
                        {uom.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={styles.label}>Cantitate pachet</label>
                  <input
                    type="number"
                    step="0.01"
                    style={styles.input}
                    value={newIngredient.preferredPackageQty}
                    onChange={(e) =>
                      updateNewIngredient(
                        "preferredPackageQty",
                        e.target.value
                      )
                    }
                    placeholder="Ex: 1 / 10 / 0.5"
                  />
                </div>

                <div>
                  <label style={styles.label}>Tip ambalaj</label>
                  <input
                    style={styles.input}
                    value={newIngredient.preferredPackageLabel}
                    onChange={(e) =>
                      updateNewIngredient(
                        "preferredPackageLabel",
                        e.target.value
                      )
                    }
                    placeholder="Ex: sticlă, pungă, caserolă"
                  />
                </div>

                <div>
                  <label style={styles.label}>Preț estimat pachet</label>
                  <input
                    type="number"
                    step="0.01"
                    style={styles.input}
                    value={newIngredient.lastPrice}
                    onChange={(e) =>
                      updateNewIngredient("lastPrice", e.target.value)
                    }
                    placeholder="Ex: 10.99"
                  />
                </div>

                <div>
                  <label style={styles.label}>Monedă</label>
                  <input
                    style={styles.input}
                    value={newIngredient.currency}
                    onChange={(e) =>
                      updateNewIngredient("currency", e.target.value)
                    }
                    placeholder="RON"
                  />
                </div>
              </div>
            </div>

            <div style={styles.modalActions}>
              <button
                style={styles.secondaryButton}
                onClick={closeNewIngredientModal}
              >
                Anulează
              </button>

              <button style={styles.saveButton} onClick={handleCreateIngredient}>
                Salvează ingredientul
              </button>
            </div>
          </div>
        </div>
      )}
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
    padding: "34px",
    overflowY: "auto",
    overflowX: "hidden",
    scrollBehavior: "smooth",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "26px",
  },

  title: {
    margin: 0,
    fontSize: "34px",
  },

  subtitle: {
    color: "#64748b",
  },

  backButton: {
    border: "1px solid #cbd5e1",
    background: "white",
    padding: "13px 18px",
    borderRadius: "14px",
    fontWeight: "800",
    cursor: "pointer",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "1.5fr 0.8fr",
    gap: "22px",
    marginBottom: "22px",
  },

  card: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "24px",
    marginBottom: "22px",
    boxShadow: "0 10px 25px rgba(15,23,42,0.04)",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "18px",
    gap: "14px",
  },

  sectionTitle: {
    margin: "0 0 18px 0",
    fontSize: "22px",
  },

  sectionTitleNoMargin: {
    margin: 0,
    fontSize: "22px",
  },

  sectionDescription: {
    margin: "8px 0 0",
    color: "#64748b",
    fontSize: "14px",
    lineHeight: 1.5,
  },

  label: {
    display: "block",
    fontWeight: "800",
    marginBottom: "8px",
    marginTop: "14px",
  },

  input: {
    width: "100%",
    padding: "13px 14px",
    borderRadius: "14px",
    border: "1px solid #cbd5e1",
    fontSize: "15px",
    outline: "none",
    background: "white",
  },

  textarea: {
    width: "100%",
    minHeight: "110px",
    padding: "13px 14px",
    borderRadius: "14px",
    border: "1px solid #cbd5e1",
    fontSize: "15px",
    outline: "none",
    resize: "vertical",
  },

  inlineGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "14px",
  },

  inlineGridTwo: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
  },

  infoBox: {
    marginTop: "14px",
    padding: "13px 14px",
    borderRadius: "14px",
    border: "1px solid #bbf7d0",
    background: "#ecfdf5",
    color: "#047857",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    fontSize: "14px",
  },

  uploadBox: {
    height: "270px",
    border: "2px dashed #cbd5e1",
    borderRadius: "22px",
    background: "#f8fafc",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  uploadPlaceholder: {
    textAlign: "center",
    color: "#64748b",
  },

  uploadIcon: {
    fontSize: "42px",
    display: "block",
    marginBottom: "12px",
  },

  preview: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  fileInput: {
    marginTop: "10px",
  },

  note: {
    color: "#64748b",
    fontSize: "14px",
    lineHeight: "1.5",
  },

  tagGroups: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "18px",
  },

  tagGroup: {
    padding: "16px",
    borderRadius: "18px",
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
  },

  tagGroupTitle: {
    marginBottom: "12px",
    fontWeight: "900",
    color: "#0f172a",
  },

  tagChips: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
  },

  tagChip: {
    border: "1px solid #cbd5e1",
    background: "white",
    color: "#334155",
    padding: "8px 12px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: "800",
    cursor: "pointer",
  },

  tagChipSelected: {
    background: "#059669",
    borderColor: "#059669",
    color: "white",
    boxShadow: "0 8px 18px rgba(5,150,105,0.18)",
  },

  smallButton: {
    background: "#059669",
    color: "white",
    border: "none",
    padding: "11px 16px",
    borderRadius: "12px",
    fontWeight: "800",
    cursor: "pointer",
  },

  secondarySmallButton: {
    background: "white",
    color: "#047857",
    border: "1px solid #bbf7d0",
    padding: "11px 16px",
    borderRadius: "12px",
    fontWeight: "800",
    cursor: "pointer",
    marginTop: "6px",
  },

  ingredientRow: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr 1fr auto auto",
    gap: "12px",
    marginBottom: "12px",
    alignItems: "center",
  },

  inlineNewIngredientButton: {
    background: "#eff6ff",
    color: "#1d4ed8",
    border: "1px solid #bfdbfe",
    padding: "11px 14px",
    borderRadius: "12px",
    fontWeight: "800",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },

  stepBox: {
    marginBottom: "18px",
    borderBottom: "1px solid #e2e8f0",
    paddingBottom: "18px",
  },

  removeButton: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    padding: "11px 14px",
    borderRadius: "12px",
    fontWeight: "800",
    cursor: "pointer",
  },

  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "14px",
    paddingBottom: "40px",
  },

  secondaryButton: {
    background: "white",
    color: "#0f172a",
    border: "1px solid #cbd5e1",
    padding: "14px 22px",
    borderRadius: "14px",
    fontWeight: "800",
    cursor: "pointer",
  },

  saveButton: {
    background: "#059669",
    color: "white",
    border: "none",
    padding: "14px 24px",
    borderRadius: "14px",
    fontWeight: "900",
    cursor: "pointer",
  },

  successBox: {
    background: "#dcfce7",
    color: "#166534",
    border: "1px solid #86efac",
    padding: "14px 18px",
    borderRadius: "14px",
    fontWeight: "800",
    marginBottom: "20px",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.45)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
    padding: "24px",
  },

  modal: {
    width: "min(920px, 100%)",
    maxHeight: "92vh",
    overflowY: "auto",
    background: "white",
    borderRadius: "26px",
    padding: "26px",
    boxShadow: "0 30px 80px rgba(15,23,42,0.28)",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "18px",
    marginBottom: "12px",
  },

  modalTitle: {
    margin: 0,
    fontSize: "26px",
    fontWeight: "900",
  },

  modalSubtitle: {
    margin: "6px 0 0",
    color: "#64748b",
    lineHeight: 1.5,
  },

  modalCloseButton: {
    width: "38px",
    height: "38px",
    borderRadius: "999px",
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
    cursor: "pointer",
    fontSize: "26px",
    lineHeight: 1,
    color: "#475569",
  },

  newIngredientImageSection: {
    display: "grid",
    gridTemplateColumns: "180px 1fr",
    gap: "18px",
    alignItems: "center",
    padding: "16px",
    border: "1px solid #e2e8f0",
    borderRadius: "20px",
    background: "#f8fafc",
    marginBottom: "18px",
  },

  newIngredientImageBox: {
    height: "150px",
    border: "2px dashed #cbd5e1",
    borderRadius: "18px",
    background: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  newIngredientPreview: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  modalGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
  },

  modalSubsection: {
    marginTop: "22px",
    paddingTop: "18px",
    borderTop: "1px solid #e2e8f0",
  },

  modalSubsectionTitle: {
    margin: "0 0 8px",
    fontSize: "18px",
    fontWeight: "900",
  },

  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "14px",
    marginTop: "24px",
  },
};