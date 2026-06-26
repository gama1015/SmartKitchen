import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import HouseholdSidebar from "../components/HouseholdSidebar";

const API_BASE_URL = "http://localhost:5000";

export default function Recipes() {
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const expiringIngredient = queryParams.get("ingredient") || "";
  const expiringFlow = queryParams.get("expiring") === "true";

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  const USER_ID = user?.id || "e22a871c-8355-426d-98b5-695537aac8de";

  const fallbackRecipeImage =
    "https://images.unsplash.com/photo-1543353071-873f17a7a088?auto=format&fit=crop&w=1200&q=80";

  const fallbackIngredientImage =
    "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=120&h=120&q=80";

  const categories = ["Mic dejun", "Pranz", "Cina", "Desert"];

  const displayCategory = {
    "Mic dejun": "Mic dejun",
    Pranz: "Prânz",
    Cina: "Cină",
    Desert: "Desert",
  };

  const [recipes, setRecipes] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [favoriteRecipes, setFavoriteRecipes] = useState([]);
  const [hoveredRecipe, setHoveredRecipe] = useState(null);
  const [zoomImage, setZoomImage] = useState(null);

  function getFullImageUrl(imageUrl) {
    if (!imageUrl) return null;

    if (
      String(imageUrl).startsWith("http://") ||
      String(imageUrl).startsWith("https://")
    ) {
      return imageUrl;
    }

    if (String(imageUrl).startsWith("/uploads")) {
      return `${API_BASE_URL}${imageUrl}`;
    }

    if (String(imageUrl).startsWith("uploads")) {
      return `${API_BASE_URL}/${imageUrl}`;
    }

    return `${API_BASE_URL}${imageUrl}`;
  }

  const normalizeText = (text = "") =>
    String(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  const normalizeUnit = (unit = "") => {
    const value = String(unit).trim();

    if (value === "L" || value === "l" || value.toLowerCase() === "liter") {
      return "l";
    }

    if (value === "ml" || value === "mL") {
      return "ml";
    }

    if (value === "kg") {
      return "kg";
    }

    if (value === "g") {
      return "g";
    }

    return value.toLowerCase();
  };

  const convertToBaseUnit = (quantity, unit) => {
    const normalizedUnit = normalizeUnit(unit);
    const numericQuantity = Number(quantity || 0);

    if (normalizedUnit === "kg") return numericQuantity * 1000;
    if (normalizedUnit === "l") return numericQuantity * 1000;

    return numericQuantity;
  };

  function getIngredientImage(item) {
    return (
      getFullImageUrl(item.image_url) ||
      getFullImageUrl(item.imageUrl) ||
      getFullImageUrl(item.image) ||
      fallbackIngredientImage
    );
  }

  async function loadStock() {
    if (!user?.tenantId) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/inventory-stock?tenantId=${user.tenantId}`
      );

      const data = await response.json();

      if (!response.ok) {
        console.error(data.error || "Nu s-a putut încărca stocul.");
        return;
      }

      const normalizedStock = data.map((item) => ({
        name: item.ingredient_name,
        displayName: item.ingredient_name,
        quantity: Number(item.quantity || 0),
        unit: item.uom_code,
        expiryStatus: item.expiry_status,
        daysUntilExpiry: item.days_until_expiry,
        image_url: item.image_url,
        imageUrl: item.image_url,
      }));

      setStockItems(normalizedStock);
    } catch (error) {
      console.error("Eroare încărcare stoc în Recipes:", error);
    }
  }

  useEffect(() => {
    async function loadRecipes() {
      try {
        const response = await fetch(`${API_BASE_URL}/recipes`);

        if (!response.ok) {
          throw new Error("Nu s-au putut încărca rețetele din baza de date.");
        }

        const data = await response.json();

        setRecipes(data);

        if (expiringIngredient) {
          const firstMatchingRecipe = data.find((recipe) =>
            (recipe.ingredients || []).some((ingredient) =>
              normalizeText(
                ingredient.name ||
                  ingredient.displayName ||
                  ingredient.ingredient_name ||
                  ""
              ).includes(normalizeText(expiringIngredient))
            )
          );

          setSelectedRecipe(firstMatchingRecipe || data[0] || null);
        } else {
          setSelectedRecipe(data[0] || null);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    async function loadFavorites() {
      try {
        const response = await fetch(`${API_BASE_URL}/favorites/${USER_ID}`);

        const data = await response.json();
        setFavoriteRecipes(data);
      } catch (error) {
        console.error("Eroare favorite:", error);
      }
    }

    loadRecipes();
    loadFavorites();
    loadStock();
  }, [expiringIngredient, user?.tenantId]);

  const getAvailableQuantity = (ingredient) => {
    return stockItems
      .filter((item) => {
        const sameName =
          normalizeText(item.name) === normalizeText(ingredient.name) ||
          normalizeText(item.name) === normalizeText(ingredient.displayName);

        const itemUnit = normalizeUnit(item.unit);
        const ingredientUnit = normalizeUnit(ingredient.unit);

        const compatibleUnits =
          itemUnit === ingredientUnit ||
          (["g", "kg"].includes(itemUnit) &&
            ["g", "kg"].includes(ingredientUnit)) ||
          (["ml", "l"].includes(itemUnit) &&
            ["ml", "l"].includes(ingredientUnit));

        return sameName && compatibleUnits;
      })
      .reduce(
        (total, item) =>
          total + convertToBaseUnit(Number(item.quantity), item.unit),
        0
      );
  };

  const getIngredientStatus = (ingredient) => {
    const available = getAvailableQuantity(ingredient);
    const required = convertToBaseUnit(ingredient.quantity, ingredient.unit);

    return {
      hasEnough: available >= required,
      missing: available >= required ? 0 : required - available,
    };
  };

  const getRecipePercent = (recipe) => {
    if (!recipe.ingredients || recipe.ingredients.length === 0) return 0;

    const ok = recipe.ingredients.filter(
      (ing) => getIngredientStatus(ing).hasEnough
    ).length;

    return Math.round((ok / recipe.ingredients.length) * 100);
  };

  const toggleCategory = (category) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  async function toggleFavorite(recipeId) {
    const isFavorite = favoriteRecipes.includes(recipeId);

    try {
      if (isFavorite) {
        await fetch(`${API_BASE_URL}/favorites`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: USER_ID,
            recipeId,
          }),
        });

        setFavoriteRecipes(favoriteRecipes.filter((id) => id !== recipeId));
      } else {
        await fetch(`${API_BASE_URL}/favorites`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: USER_ID,
            recipeId,
          }),
        });

        setFavoriteRecipes([...favoriteRecipes, recipeId]);
      }
    } catch (error) {
      console.error("Eroare favorite:", error);
    }
  }

  const filteredRecipes = recipes.filter((recipe) => {
    const searchText = normalizeText(search);

    const matchesSearch =
      normalizeText(recipe.name).includes(searchText) ||
      normalizeText(recipe.displayName).includes(searchText) ||
      (recipe.categories || []).some((c) =>
        normalizeText(c).includes(searchText)
      ) ||
      (recipe.displayCategories || recipe.categories || []).some((c) =>
        normalizeText(c).includes(searchText)
      ) ||
      (recipe.tags || []).some((t) => normalizeText(t).includes(searchText)) ||
      (recipe.ingredients || []).some(
        (i) =>
          normalizeText(i.name).includes(searchText) ||
          normalizeText(i.displayName).includes(searchText)
      );

    const matchesCategory =
      selectedCategories.length === 0 ||
      (recipe.categories || []).some((c) =>
        selectedCategories.some(
          (selected) => normalizeText(selected) === normalizeText(c)
        )
      );

    const matchesFavorites =
      !showOnlyFavorites || favoriteRecipes.includes(recipe.id);

    const matchesExpiringIngredient =
      !expiringIngredient ||
      (recipe.ingredients || []).some((ingredient) =>
        normalizeText(
          ingredient.name ||
            ingredient.displayName ||
            ingredient.ingredient_name ||
            ""
        ).includes(normalizeText(expiringIngredient))
      );

    return (
      matchesSearch &&
      matchesCategory &&
      matchesFavorites &&
      matchesExpiringIngredient
    );
  });

  if (loading) {
    return (
      <div style={styles.page}>
        <HouseholdSidebar activePage="recipes" />
        <main style={styles.main}>
          <h1>Se încarcă rețetele...</h1>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.page}>
        <HouseholdSidebar activePage="recipes" />
        <main style={styles.main}>
          <h1 style={{ color: "#dc2626" }}>Eroare</h1>
          <p>{error}</p>
        </main>
      </div>
    );
  }

  if (!selectedRecipe) {
    return (
      <div style={styles.page}>
        <HouseholdSidebar activePage="recipes" />
        <main style={styles.main}>
          <h1>Nu există rețete în baza de date.</h1>
        </main>
      </div>
    );
  }

  const selectedIsFavorite = favoriteRecipes.includes(selectedRecipe.id);

  const selectedImage =
    getFullImageUrl(selectedRecipe.image) ||
    getFullImageUrl(selectedRecipe.imageUrl) ||
    getFullImageUrl(selectedRecipe.image_url) ||
    fallbackRecipeImage;

  const totalRecipes = recipes.length;
  const totalFavorites = favoriteRecipes.length;
  const cookableRecipes = recipes.filter(
    (recipe) => getRecipePercent(recipe) === 100
  ).length;

  return (
    <div style={styles.page}>
      <HouseholdSidebar activePage="recipes" />

      <main style={styles.main}>
        <header style={styles.header}>
          <div style={styles.headerTopRow}>
            <div style={styles.headerTitleLine}>
              <h1 style={styles.title}>📚 Biblioteca de rețete</h1>

              <p style={styles.motto}>
                🌿 Descoperă rețete delicioase, organizate inteligent pentru
                bucătăria ta. 🌿
              </p>
            </div>
          </div>

          <div style={styles.headerBottomRow}>
            <div style={styles.quickStats}>
              <div style={styles.quickStatCard}>
                <span style={styles.quickStatIcon}>📚</span>
                <div>
                  <strong>{totalRecipes}</strong>
                  <span> rețete</span>
                </div>
              </div>

              <div style={styles.quickStatCard}>
                <span style={styles.quickStatIcon}>❤️</span>
                <div>
                  <strong>{totalFavorites}</strong>
                  <span> favorite</span>
                </div>
              </div>

              <div style={styles.quickStatCard}>
                <span style={styles.quickStatIcon}>🥗</span>
                <div>
                  <strong>{cookableRecipes}</strong>
                  <span> pot fi gătite</span>
                </div>
              </div>
            </div>

            <div style={styles.topActions}>
              <Link
                to={`/cooking-mode?id=${selectedRecipe.id}`}
                style={styles.topGreenAction}
              >
                👨‍🍳 Gătește acum
              </Link>

              <button style={styles.topSoftAction}>
                🛒 Completează lista de cumpărături
              </button>

              <button style={styles.topSoftAction}>
                📅 Adaugă în planul de mese
              </button>

              <button
                style={styles.primaryButton}
                onClick={() => navigate("/create-recipe")}
              >
                + Creează rețetă nouă
              </button>
            </div>
          </div>
        </header>

        {expiringFlow && expiringIngredient && (
          <div style={styles.expiringRecipeBanner}>
            <div style={styles.expiringRecipeBannerText}>
              <strong>Gătește și salvează: {expiringIngredient}</strong>
              <span>
                Aceste rețete folosesc ingredientul care urmează să expire.
              </span>
            </div>

            <button
              style={styles.clearExpiringButton}
              onClick={() => navigate("/recipes")}
            >
              Vezi toate rețetele
            </button>
          </div>
        )}

        <section style={styles.contentGrid}>
          <div style={styles.leftPanel}>
            <div style={styles.filters}>
              <div style={styles.searchWrapper}>
                <span style={styles.searchIcon}>🔍</span>

                <input
                  style={styles.searchInput}
                  placeholder="Caută rețetă, ingredient sau categorie..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div style={styles.chips}>
                {categories.map((category) => (
                  <button
                    key={category}
                    style={{
                      ...styles.chip,
                      ...(selectedCategories.includes(category)
                        ? styles.chipActive
                        : {}),
                    }}
                    onClick={() => toggleCategory(category)}
                  >
                    {displayCategory[category]}
                  </button>
                ))}

                <button
                  style={{
                    ...styles.chip,
                    ...(showOnlyFavorites ? styles.chipActive : {}),
                  }}
                  onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                >
                  ❤️ Favorite
                </button>
              </div>
            </div>

            <div style={styles.recipeList}>
              {filteredRecipes.map((recipe) => {
                const isFavorite = favoriteRecipes.includes(recipe.id);

                const recipeImage =
                  getFullImageUrl(recipe.image) ||
                  getFullImageUrl(recipe.imageUrl) ||
                  getFullImageUrl(recipe.image_url) ||
                  fallbackRecipeImage;

                return (
                  <button
                    key={recipe.id}
                    style={{
                      ...styles.recipeCard,
                      ...(hoveredRecipe === recipe.id
                        ? styles.recipeCardHover
                        : {}),
                      ...(selectedRecipe.id === recipe.id
                        ? styles.recipeCardActive
                        : {}),
                    }}
                    onMouseEnter={() => setHoveredRecipe(recipe.id)}
                    onMouseLeave={() => setHoveredRecipe(null)}
                    onClick={() => setSelectedRecipe(recipe)}
                  >
                    <img
                      src={recipeImage}
                      alt={recipe.displayName}
                      style={styles.cardImage}
                    />

                    <div style={styles.cardContent}>
                      <div style={styles.recipeTitleRow}>
                        <h3 style={styles.recipeCardTitle}>
                          {recipe.displayName}
                        </h3>

                        <button
                          type="button"
                          title={
                            isFavorite
                              ? "Elimină de la favorite"
                              : "Adaugă la favorite"
                          }
                          style={{
                            ...styles.favoriteButton,
                            color: isFavorite ? "#ef4444" : "#94a3b8",
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(recipe.id);
                          }}
                        >
                          {isFavorite ? "❤️" : "🤍"}
                        </button>
                      </div>

                      <p style={styles.recipeCardCategory}>
                        {(recipe.displayCategories || recipe.categories || [])
                          .slice(0, 3)
                          .join(" / ")}
                      </p>

                      <span style={styles.smallMeta}>
                        <span style={styles.time}>
                          <span style={styles.clock}>⏱️</span>
                          {recipe.timeMinutes} min
                        </span>

                        <span>🍽️ {recipe.servings} porții</span>
                        <span>{recipe.displayDifficulty}</span>
                      </span>

                      <p style={styles.stockPercent}>
                        Stoc disponibil: {getRecipePercent(recipe)}%
                      </p>
                    </div>
                  </button>
                );
              })}

              {filteredRecipes.length === 0 && (
                <div style={styles.emptyFavoritesBox}>
                  <strong>Nu există rețete pentru filtrul selectat.</strong>
                  <p>
                    Schimbă categoria, caută alt termen sau dezactivează filtrul
                    Favorite.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div style={styles.details}>
            <div style={styles.recipeOverviewHeader}>
              <div style={styles.recipeTitleArea}>
                <div style={styles.recipeTitleRowTop}>
                  <h2 style={styles.recipeOverviewTitle}>
                    {selectedRecipe.displayName}
                  </h2>

                  <button
                    type="button"
                    style={{
                      ...styles.inlineFavoriteButton,
                      ...(selectedIsFavorite
                        ? styles.inlineFavoriteButtonActive
                        : {}),
                    }}
                    onClick={() => toggleFavorite(selectedRecipe.id)}
                  >
                    {selectedIsFavorite
                      ? "❤️ În favorite"
                      : "🤍 Adaugă la favorite"}
                  </button>
                </div>

                <p style={styles.recipeOverviewCategory}>
                  {(selectedRecipe.displayCategories ||
                    selectedRecipe.categories ||
                    [])
                    .slice(0, 2)
                    .join(" / ")}
                </p>
              </div>

              <div style={styles.recipeStats}>
                <div style={styles.statBox}>
                  <span style={styles.statIcon}>⏱️</span>
                  <div>
                    <span style={styles.statLabel}>Timp total</span>
                    <strong style={styles.statValue}>
                      {selectedRecipe.timeMinutes} min
                    </strong>
                  </div>
                </div>

                <div style={styles.statBox}>
                  <span style={styles.statIcon}>🍽️</span>
                  <div>
                    <span style={styles.statLabel}>Porții</span>
                    <strong style={styles.statValue}>
                      {selectedRecipe.servings}
                    </strong>
                  </div>
                </div>

                <div style={styles.statBox}>
                  <span style={styles.statIcon}>📊</span>
                  <div>
                    <span style={styles.statLabel}>Dificultate</span>
                    <strong style={styles.statValue}>
                      {selectedRecipe.displayDifficulty}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                ...styles.heroClean,
                backgroundImage: `url(${selectedImage})`,
              }}
              onClick={() => setZoomImage(selectedImage)}
              title="Click pentru mărire"
            ></div>

            {selectedRecipe.description && (
              <div style={styles.descriptionCard}>
                <div style={styles.descriptionHeader}>
                  <span style={styles.descriptionIcon}>📝</span>
                  <span>Despre rețetă</span>
                </div>

                <p style={styles.descriptionText}>
                  {selectedRecipe.description}
                </p>
              </div>
            )}

            <div style={styles.detailsGrid}>
              <div style={styles.block}>
                <div style={styles.blockHeader}>
                  <span style={styles.blockIcon}>🥣</span>
                  <h3 style={styles.blockTitle}>Ingrediente necesare</h3>
                </div>

                {(selectedRecipe.ingredients || []).map((item) => {
                  const status = getIngredientStatus(item);
                  const ingredientImage = getIngredientImage(item);

                  return (
                    <div key={`${item.name}-${item.unit}`} style={styles.row}>
                      <div style={styles.ingredientLeft}>
                        <span
                          style={{
                            ...styles.statusPill,
                            ...(status.hasEnough
                              ? styles.statusPillOk
                              : styles.statusPillMissing),
                          }}
                        >
                          {status.hasEnough ? "✓" : "×"}
                        </span>

                        <img
                          src={ingredientImage}
                          alt={item.displayName}
                          style={styles.ingredientImage}
                          onClick={() => setZoomImage(ingredientImage)}
                          title="Click pentru mărire"
                        />

                        <span style={styles.ingredientName}>
                          {item.displayName}
                        </span>
                      </div>

                      <strong style={styles.quantityBadge}>
                        {item.quantity} {item.unit}
                      </strong>
                    </div>
                  );
                })}
              </div>

              <div style={styles.block}>
                <div style={styles.blockHeader}>
                  <span style={styles.blockIcon}>👨‍🍳</span>
                  <h3 style={styles.blockTitle}>Pași de preparare</h3>
                </div>

                {(selectedRecipe.steps || []).map((step, index) => (
                  <div key={index} style={styles.stepRow}>
                    <span style={styles.stepNumber}>{index + 1}</span>
                    <p style={styles.stepText}>{step}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {zoomImage && (
        <div
          style={styles.imageZoomOverlay}
          onClick={() => setZoomImage(null)}
        >
          <img src={zoomImage} alt="Zoom" style={styles.zoomedImage} />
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
    padding: "18px 8px 0 34px",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
  },

  headerTopRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },

  headerTitleLine: {
    display: "flex",
    alignItems: "center",
    gap: "34px",
    flexWrap: "wrap",
  },

  motto: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "24px",
    fontWeight: "600",
    fontStyle: "italic",
    color: "#059669",
    letterSpacing: "0.3px",
    lineHeight: "1.3",
    textShadow: "0 1px 1px rgba(0,0,0,0.04)",
    marginLeft: "165px",
    marginTop: "-1px",
  },

  headerBottomRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "22px",
  },

  header: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "14px",
    flexShrink: 0,
  },

  title: {
    fontSize: "34px",
    margin: 0,
    letterSpacing: "-0.8px",
  },

  quickStats: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },

  quickStatCard: {
    background: "rgba(255,255,255,0.86)",
    border: "1px solid #e2e8f0",
    borderRadius: "16px",
    padding: "10px 14px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    minWidth: "118px",
    boxShadow: "0 8px 18px rgba(15,23,42,0.05)",
  },

  quickStatIcon: {
    fontSize: "20px",
  },

  topActions: {
    display: "flex",
    gap: "14px",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    maxWidth: "980px",
    margin: "0 auto",
  },

  topGreenAction: {
    background: "#059669",
    color: "white",
    border: "none",
    padding: "9px 14px",
    borderRadius: "14px",
    fontWeight: "900",
    textDecoration: "none",
    boxShadow: "0 10px 20px rgba(5,150,105,0.18)",
  },

  topSoftAction: {
    background: "white",
    color: "#0f172a",
    border: "1px solid #cbd5e1",
    padding: "9px 14px",
    borderRadius: "14px",
    fontWeight: "900",
    cursor: "pointer",
  },

  primaryButton: {
    background: "#059669",
    color: "white",
    border: "none",
    padding: "9px 14px",
    borderRadius: "16px",
    fontWeight: "900",
    cursor: "pointer",
    boxShadow: "0 10px 22px rgba(5,150,105,0.20)",
  },

  expiringRecipeBanner: {
    background: "#fff7ed",
    border: "1px solid #fed7aa",
    borderRadius: "22px",
    padding: "16px 20px",
    marginBottom: "16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "18px",
    color: "#9a3412",
    fontWeight: "800",
    boxShadow: "0 10px 22px rgba(251,146,60,0.10)",
    flexShrink: 0,
  },

  expiringRecipeBannerText: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },

  clearExpiringButton: {
    border: "none",
    background: "#ea580c",
    color: "white",
    padding: "10px 16px",
    borderRadius: "14px",
    fontWeight: "900",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },

  contentGrid: {
    display: "grid",
    gridTemplateColumns: "420px minmax(0, 1fr)",
    gap: "24px",
    alignItems: "stretch",
    flex: 1,
    minHeight: 0,
    height: "100%",
  },

  leftPanel: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
    minHeight: 0,
  },

  filters: {
    background: "white",
    padding: "16px",
    borderRadius: "24px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 10px 24px rgba(15,23,42,0.04)",
    flexShrink: 0,
  },

  searchWrapper: {
    display: "flex",
    alignItems: "center",
    background: "#ffffff",
    borderRadius: "18px",
    border: "2px solid #e2e8f0",
    padding: "11px 14px",
    boxShadow: "0 6px 14px rgba(15,23,42,0.06)",
    marginBottom: "14px",
  },

  searchIcon: {
    fontSize: "18px",
    marginRight: "10px",
    opacity: 0.65,
  },

  searchInput: {
    border: "none",
    outline: "none",
    width: "100%",
    fontSize: "15px",
    background: "transparent",
    color: "#0f172a",
  },

  chips: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  chip: {
    padding: "10px 15px",
    borderRadius: "999px",
    border: "1px solid #cbd5e1",
    background: "white",
    fontWeight: "900",
    cursor: "pointer",
    color: "#0f172a",
  },

  chipActive: {
    background: "#059669",
    color: "white",
    border: "1px solid #059669",
    boxShadow: "0 8px 18px rgba(5,150,105,0.18)",
  },

  recipeList: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    paddingRight: "8px",
    paddingTop: "6px",
  },

  recipeCard: {
    background: "white",
    padding: "14px",
    borderRadius: "24px",
    textAlign: "left",
    cursor: "pointer",
    display: "grid",
    gridTemplateColumns: "112px 1fr",
    gap: "14px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 8px 20px rgba(15,23,42,0.04)",
    transition: "all 0.22s ease",
  },

  recipeCardHover: {
    transform: "translateY(-2px)",
    border: "1px solid rgba(5,150,105,0.45)",
    boxShadow: "0 12px 26px rgba(5,150,105,0.14)",
  },

  recipeCardActive: {
    border: "2px solid #059669",
    boxShadow: "0 14px 28px rgba(5,150,105,0.14)",
  },

  cardImage: {
    width: "112px",
    height: "105px",
    objectFit: "cover",
    borderRadius: "18px",
    background: "#f1f5f9",
  },

  cardContent: {
    minWidth: 0,
  },

  recipeTitleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "10px",
  },

  recipeCardTitle: {
    margin: 0,
    fontSize: "17px",
    lineHeight: "1.25",
    color: "#020617",
  },

  recipeCardCategory: {
    color: "#64748b",
    fontSize: "13px",
    fontWeight: "700",
    margin: "10px 0 8px 0",
  },

  favoriteButton: {
    border: "1px solid #e2e8f0",
    background: "rgba(255,255,255,0.96)",
    minWidth: "42px",
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    fontSize: "21px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 8px 16px rgba(15,23,42,0.10)",
    lineHeight: 1,
  },

  smallMeta: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    flexWrap: "wrap",
    fontSize: "13px",
    color: "#0f172a",
    fontWeight: "700",
  },

  time: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    fontWeight: "800",
  },

  clock: {
    fontSize: "18px",
    lineHeight: 1,
  },

  stockPercent: {
    marginTop: "9px",
    marginBottom: 0,
    fontWeight: "900",
    color: "#059669",
    fontSize: "14px",
  },

  emptyFavoritesBox: {
    background: "white",
    border: "1px dashed #cbd5e1",
    borderRadius: "20px",
    padding: "20px",
    color: "#64748b",
    lineHeight: "1.6",
  },

  details: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "30px",
    padding: "26px",
    boxShadow: "0 16px 34px rgba(15,23,42,0.06)",
    overflowY: "auto",
    minHeight: 0,
    height: "100%",
  },

  recipeOverviewHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    marginBottom: "20px",
  },

  recipeOverviewTitle: {
    margin: "0 0 8px 0",
    fontSize: "34px",
    lineHeight: "1.1",
    letterSpacing: "-0.9px",
    color: "#0f172a",
  },

  recipeOverviewCategory: {
    margin: 0,
    color: "#64748b",
    fontSize: "16px",
    fontWeight: "800",
  },

  recipeStats: {
    display: "flex",
    gap: "12px",
    flexWrap: "nowrap",
    margin: 0,
  },

  statBox: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "18px",
    padding: "14px 16px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    minWidth: "120px",
    boxShadow: "0 6px 14px rgba(15,23,42,0.04)",
  },

  statIcon: {
    fontSize: "26px",
    lineHeight: 1,
  },

  statLabel: {
    display: "block",
    fontSize: "12px",
    color: "#64748b",
    marginBottom: "3px",
    fontWeight: "800",
  },

  statValue: {
    display: "block",
    color: "#0f172a",
    fontSize: "15px",
    fontWeight: "900",
  },

  heroClean: {
    height: "320px",
    borderRadius: "26px",
    backgroundSize: "cover",
    backgroundPosition: "center",
    overflow: "hidden",
    marginBottom: "22px",
    boxShadow: "0 16px 34px rgba(15,23,42,0.08)",
    cursor: "zoom-in",
  },

  descriptionCard: {
    background: "linear-gradient(180deg, #ffffff, #f8fafc)",
    border: "1px solid #e2e8f0",
    borderRadius: "20px",
    padding: "16px 20px",
    boxShadow: "0 8px 18px rgba(15,23,42,0.04)",
    marginBottom: "22px",
  },

  descriptionHeader: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "18px",
    fontWeight: "900",
    marginBottom: "8px",
    color: "#0f172a",
  },

  descriptionIcon: {
    fontSize: "32px",
    lineHeight: 1,
  },

  descriptionText: {
    color: "#334155",
    lineHeight: "1.7",
    fontSize: "15px",
    margin: 0,
  },

  detailsGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px",
    marginBottom: "20px",
  },

  block: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "22px",
    boxShadow: "0 10px 24px rgba(15,23,42,0.04)",
  },

  blockHeader: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "16px",
  },

  blockIcon: {
    width: "38px",
    height: "38px",
    borderRadius: "14px",
    background: "#ecfdf5",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
  },

  blockTitle: {
    margin: 0,
    fontSize: "21px",
    color: "#0f172a",
  },

  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1px solid #e2e8f0",
    padding: "13px 0",
    gap: "12px",
  },

  ingredientLeft: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    minWidth: 0,
  },

  statusPill: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "900",
    fontSize: "18px",
    flexShrink: 0,
  },

  statusPillOk: {
    background: "#dcfce7",
    color: "#15803d",
  },

  statusPillMissing: {
    background: "#ffe4e6",
    color: "#e11d48",
  },

  ingredientName: {
    fontWeight: "800",
    color: "#0f172a",
    minWidth: "70px",
  },

  ingredientImage: {
    width: "44px",
    height: "44px",
    borderRadius: "14px",
    objectFit: "cover",
    border: "1px solid #e2e8f0",
    background: "white",
    flexShrink: 0,
    cursor: "zoom-in",
  },

  quantityBadge: {
    background: "#f1f5f9",
    color: "#0f172a",
    border: "1px solid #e2e8f0",
    borderRadius: "999px",
    padding: "7px 11px",
    fontSize: "14px",
    whiteSpace: "nowrap",
  },

  stepRow: {
    display: "grid",
    gridTemplateColumns: "34px 1fr",
    gap: "12px",
    alignItems: "start",
    padding: "12px 0",
    borderBottom: "1px solid #e2e8f0",
  },

  stepNumber: {
    width: "34px",
    height: "34px",
    borderRadius: "50%",
    background: "#059669",
    color: "white",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "900",
    boxShadow: "0 8px 16px rgba(5,150,105,0.18)",
  },

  stepText: {
    margin: 0,
    lineHeight: "1.75",
    color: "#334155",
    fontSize: "15px",
  },

  recipeTitleArea: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },

  recipeTitleRowTop: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    flexWrap: "wrap",
  },

  inlineFavoriteButton: {
    border: "1px solid #fecdd3",
    background: "#fff1f2",
    color: "#e11d48",
    padding: "10px 14px",
    borderRadius: "999px",
    fontWeight: "800",
    cursor: "pointer",
    fontSize: "14px",
    transition: "all 0.2s ease",
    whiteSpace: "nowrap",
    marginLeft: "6px",
  },

  inlineFavoriteButtonActive: {
    background: "#ffe4e6",
    color: "#be123c",
    border: "1px solid #fda4af",
    transform: "translateY(2px)",
    marginLeft: "10px",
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