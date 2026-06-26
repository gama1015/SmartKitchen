import React from "react";
import { Link } from "react-router-dom";
import HouseholdSidebar from "../components/HouseholdSidebar";

export default function WhatCanICook({ stockItems = [] }) {
  const recipes = [
    {
      name: "Omletă",
      time: "10 min",
      servings: 1,
      ingredients: [
        { name: "Ouă", quantity: 2, unit: "buc" },
        { name: "Ulei", quantity: 10, unit: "ml" }
      ]
    },
    {
      name: "Paste cu sos de roșii",
      time: "25 min",
      servings: 2,
      ingredients: [
        { name: "Paste", quantity: 200, unit: "g" },
        { name: "Roșii", quantity: 300, unit: "g" },
        { name: "Ulei", quantity: 20, unit: "ml" }
      ]
    },
    {
      name: "Salată simplă",
      time: "8 min",
      servings: 1,
      ingredients: [
        { name: "Roșii", quantity: 200, unit: "g" },
        { name: "Brânză", quantity: 100, unit: "g" }
      ]
    },
    {
      name: "Clătite simple",
      time: "30 min",
      servings: 4,
      ingredients: [
        { name: "Lapte", quantity: 500, unit: "ml" },
        { name: "Ouă", quantity: 2, unit: "buc" },
        { name: "Făină", quantity: 250, unit: "g" },
        { name: "Zahăr", quantity: 30, unit: "g" },
        { name: "Ulei", quantity: 20, unit: "ml" }
      ]
    }
  ];

  const convertToBaseUnit = (quantity, unit) => {
    if (unit === "kg") return quantity * 1000;
    if (unit === "L") return quantity * 1000;
    return quantity;
  };

  const getCompatibleStock = (ingredient) => {
    return stockItems.filter((item) => {
      const sameName =
        item.name.toLowerCase() === ingredient.name.toLowerCase();

      const compatibleUnits =
        item.unit === ingredient.unit ||
        (["g", "kg"].includes(item.unit) &&
          ["g", "kg"].includes(ingredient.unit)) ||
        (["ml", "L"].includes(item.unit) &&
          ["ml", "L"].includes(ingredient.unit));

      return sameName && compatibleUnits;
    });
  };

  const getAvailableQuantity = (ingredient) => {
    const compatibleStock = getCompatibleStock(ingredient);

    return compatibleStock.reduce((total, item) => {
      return total + convertToBaseUnit(Number(item.quantity), item.unit);
    }, 0);
  };

  const getRequiredQuantity = (ingredient) => {
    return convertToBaseUnit(Number(ingredient.quantity), ingredient.unit);
  };

  const getRecipeStatus = (recipe) => {
    const details = recipe.ingredients.map((ingredient) => {
      const available = getAvailableQuantity(ingredient);
      const required = getRequiredQuantity(ingredient);
      const hasEnough = available >= required;

      return {
        ...ingredient,
        available,
        required,
        hasEnough,
        missingQuantity: hasEnough ? 0 : required - available
      };
    });

    const availableCount = details.filter((item) => item.hasEnough).length;

    const percent = Math.round(
      (availableCount / recipe.ingredients.length) * 100
    );

    const missing = details.filter((item) => !item.hasEnough);

    return { percent, missing, details };
  };

  const sortedRecipes = [...recipes].sort((a, b) => {
    return getRecipeStatus(b).percent - getRecipeStatus(a).percent;
  });

  return (
    <div style={styles.page}>
      <HouseholdSidebar activePage="cook" />

      <main style={styles.main}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>🔎 Ce pot găti?</h1>
            <p style={styles.subtitle}>
              Sugestii calculate pe baza stocului curent din dashboard.
            </p>
          </div>

          <Link to="/household-dashboard" style={styles.backButton}>
            Înapoi la dashboard
          </Link>
        </header>

        {stockItems.length === 0 ? (
          <section style={styles.emptyBox}>
            <h3>Nu ai produse în stoc</h3>
            <p>Adaugă produse în stoc pentru a primi sugestii de rețete.</p>

            <Link to="/household-dashboard" style={styles.primaryButton}>
              + Adaugă în stoc
            </Link>
          </section>
        ) : (
          <section style={styles.grid}>
            {sortedRecipes.map((recipe) => {
              const status = getRecipeStatus(recipe);

              return (
                <div key={recipe.name} style={styles.card}>
                  <div style={styles.cardHeader}>
                    <h3>{recipe.name}</h3>

                    <span
                      style={{
                        ...styles.percentBadge,
                        background:
                          status.percent === 100 ? "#d1fae5" : "#fef3c7",
                        color:
                          status.percent === 100 ? "#065f46" : "#92400e"
                      }}
                    >
                      {status.percent}%
                    </span>
                  </div>

                  <p style={styles.meta}>
                    ⏱️ {recipe.time} · 🍽️ {recipe.servings} porții
                  </p>

                  {status.percent === 100 ? (
                    <p style={styles.success}>✔️ Poți găti acum</p>
                  ) : (
                    <div>
                      <p style={styles.warning}>Îți lipsesc:</p>

                      <ul style={styles.missingList}>
                        {status.missing.map((item) => (
                          <li key={item.name}>
                            {item.name} — lipsește {item.missingQuantity}{" "}
                            {item.unit === "kg"
                              ? "g"
                              : item.unit === "L"
                              ? "ml"
                              : item.unit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div style={styles.ingredientsBox}>
                    <strong>Ingrediente:</strong>

                    {status.details.map((item) => (
                      <div key={item.name} style={styles.ingredientRow}>
                        <span>{item.name}</span>
                        <span>
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    background: "#f8fafc",
    fontFamily: "Arial, sans-serif",
    color: "#0f172a"
  },

  main: {
    flex: 1,
    padding: "36px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "30px"
  },

  title: {
    fontSize: "34px",
    margin: 0
  },

  subtitle: {
    color: "#64748b"
  },

  backButton: {
    background: "#0f172a",
    color: "white",
    padding: "14px 20px",
    borderRadius: "14px",
    textDecoration: "none",
    fontWeight: "800"
  },

  primaryButton: {
    display: "inline-block",
    background: "#059669",
    color: "white",
    padding: "14px 20px",
    borderRadius: "14px",
    textDecoration: "none",
    fontWeight: "800",
    marginTop: "16px"
  },

  emptyBox: {
    background: "white",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    padding: "30px"
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "20px"
  },

  card: {
    background: "white",
    padding: "24px",
    borderRadius: "24px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 10px 25px rgba(15,23,42,0.06)"
  },

  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px"
  },

  percentBadge: {
    padding: "9px 13px",
    borderRadius: "999px",
    fontWeight: "900"
  },

  meta: {
    color: "#64748b"
  },

  success: {
    color: "#065f46",
    fontWeight: "800"
  },

  warning: {
    color: "#92400e",
    fontWeight: "800"
  },

  missingList: {
    paddingLeft: "20px",
    lineHeight: "1.8"
  },

  ingredientsBox: {
    marginTop: "18px",
    background: "#f8fafc",
    padding: "14px",
    borderRadius: "16px",
    border: "1px solid #e2e8f0"
  },

  ingredientRow: {
    display: "flex",
    justifyContent: "space-between",
    paddingTop: "8px",
    color: "#475569"
  }
};