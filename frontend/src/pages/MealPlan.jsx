import React, { useEffect, useMemo, useState } from "react";
import HouseholdSidebar from "../components/HouseholdSidebar";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  ChefHat,
  Clock,
  RotateCcw,
  Save,
  ShoppingCart,
  Sparkles,
  Trash2,
  Utensils,
} from "lucide-react";

const API_BASE = "http://localhost:5000";

const mealTypes = [
  { key: "breakfast", label: "Mic dejun" },
  { key: "lunch", label: "Prânz" },
  { key: "dinner", label: "Cină" },
];

function formatDateLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWeekDays() {
  const today = new Date();
  const days = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);

    days.push({
      date: formatDateLocal(d),
      dayName: d.toLocaleDateString("ro-RO", { weekday: "long" }),
      shortDate: d.toLocaleDateString("ro-RO", {
        day: "2-digit",
        month: "short",
      }),
      isToday: i === 0,
    });
  }

  return days;
}

function getRecipeTitle(recipe) {
  return recipe?.name || recipe?.displayName || recipe?.title || "Rețetă";
}

function getRecipeTime(recipe) {
  return (
    recipe?.timeMinutes ||
    recipe?.total_time_minutes ||
    recipe?.prepTime ||
    recipe?.cookTime ||
    recipe?.prep_time_minutes ||
    recipe?.cook_time_minutes ||
    "-"
  );
}

function getRecipeDifficulty(recipe) {
  return recipe?.displayDifficulty || recipe?.difficulty || "Ușor";
}

function normalizeText(value) {
  if (!value) return "";

  if (Array.isArray(value)) {
    return value.join(" ").toLowerCase();
  }

  return String(value).toLowerCase();
}

function recipeMatchesMeal(recipe, mealKey) {
  if (!mealKey) return true;

  const text = [
    recipe.category,
    recipe.categories,
    recipe.displayCategories,
    recipe.category_name,
    recipe.categoryName,
    recipe.displayCategory,
    recipe.meal_type,
    recipe.mealType,
    recipe.meal_types,
    recipe.mealTypes,
    recipe.type,
    recipe.tags,
    recipe.description,
    recipe.name,
    recipe.title,
  ]
    .map(normalizeText)
    .filter(Boolean)
    .join(" ");

  if (mealKey === "breakfast") {
    return (
      text.includes("mic dejun") ||
      text.includes("breakfast") ||
      text.includes("gustare")
    );
  }

  if (mealKey === "lunch") {
    return (
      text.includes("prânz") ||
      text.includes("pranz") ||
      text.includes("lunch") ||
      text.includes("fel principal") ||
      text.includes("masă consistentă") ||
      text.includes("masa consistenta")
    );
  }

  if (mealKey === "dinner") {
    return (
      text.includes("cină") ||
      text.includes("cina") ||
      text.includes("dinner") ||
      text.includes("fel principal") ||
      text.includes("masă ușoară") ||
      text.includes("masa usoara")
    );
  }

  return true;
}

function getRecipeImage(recipe) {
  if (!recipe) return null;

  const rawImage =
    recipe.image_url ||
    recipe.imageUrl ||
    recipe.recipe_image_url ||
    recipe.recipeImageUrl ||
    recipe.photo_url ||
    recipe.photoUrl ||
    recipe.image_path ||
    recipe.imagePath ||
    recipe.image ||
    recipe.photo ||
    recipe.filename;

  if (!rawImage) return null;

  if (String(rawImage).startsWith("http")) return rawImage;

  const cleanImage = String(rawImage).replaceAll("\\", "/");

  if (cleanImage.startsWith("/uploads/")) {
    return `${API_BASE}${cleanImage}`;
  }

  if (cleanImage.startsWith("uploads/")) {
    return `${API_BASE}/${cleanImage}`;
  }

  return `${API_BASE}/uploads/recipes/${cleanImage}`;
}

export default function MealPlan() {
  const [recipes, setRecipes] = useState([]);
  const [plan, setPlan] = useState({});
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [zoomImage, setZoomImage] = useState(null);
  const [toast, setToast] = useState(null);

  const [generationRules, setGenerationRules] = useState({
    respectMealType: true,
    avoidSameDayRepeat: true,
    avoidConsecutiveDaysRepeat: true,
    preferAvailableStock: false,
    prioritizeExpiringSoon: false,
    useWeekdayTimeRule: false,
    weekdayTimeMode: "average",
    weekdayTimeMinutes: 30,
    useWeekendTimeRule: false,
    weekendTimeMode: "average",
    weekendTimeMinutes: 60,
    forceFillRemaining: false,
  });

  const days = useMemo(() => getWeekDays(), []);
  const navigate = useNavigate();

  useEffect(() => {
    fetchRecipes();
    loadLatestMealPlan();
  }, []);

  function showToast(type, message) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  }

  function findRecipeMatch(recipe) {
    if (!recipe) return recipe;

    const recipeId = recipe.id || recipe.recipe_id;
    const versionId =
      recipe.recipeVersionId ||
      recipe.recipe_version_id ||
      recipe.recipeversionid;

    const found = recipes.find((r) => {
      const rId = r.id || r.recipe_id;
      const rVersionId =
        r.recipeVersionId || r.recipe_version_id || r.recipeversionid;

      return (
        String(rId) === String(recipeId) ||
        String(rVersionId) === String(versionId)
      );
    });

    return found ? { ...found, ...recipe } : recipe;
  }

  async function fetchRecipes() {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/recipes`);
      const data = await res.json();
      setRecipes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Eroare la încărcarea rețetelor:", err);
      setRecipes([]);
      showToast("error", "Rețetele nu au putut fi încărcate.");
    } finally {
      setLoading(false);
    }
  }

  async function loadLatestMealPlan() {
    try {
      const storedUser =
        localStorage.getItem("smartKitchenUser") ||
        sessionStorage.getItem("smartKitchenUser");

      if (!storedUser) return;

      const user = JSON.parse(storedUser);
      if (!user?.tenantId) return;

      const response = await fetch(
        `${API_BASE}/meal-plans/window/${user.tenantId}?startDate=${days[0].date}&endDate=${days[6].date}`
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("Eroare încărcare meal plan:", data);
        return;
      }

      if (!Array.isArray(data.meals) || data.meals.length === 0) {
        setPlan({});
        localStorage.removeItem("smartKitchenMealPlan");
        return;
      }

      const mealTypeMap = {
        BREAKFAST: "breakfast",
        LUNCH: "lunch",
        DINNER: "dinner",
      };

      const loadedPlan = {};

      data.meals.forEach((meal) => {
        const date = meal.plan_date?.slice(0, 10);
        const frontendMealType =
          mealTypeMap[String(meal.meal_type).trim().toUpperCase()];

        if (!date || !frontendMealType) return;

        loadedPlan[`${date}_${frontendMealType}`] = {
          id: meal.recipe_id,
          recipe_id: meal.recipe_id,
          recipeVersionId: meal.recipe_version_id,
          recipe_version_id: meal.recipe_version_id,
          title: meal.title,
          name: meal.title,
          prep_time_minutes: meal.prep_time_minutes,
          cook_time_minutes: meal.cook_time_minutes,
          total_time_minutes: meal.total_time_minutes,
          difficulty: meal.difficulty,
          servingsNeeded: meal.servings_needed,
          image_url: meal.image_url,
          imageUrl: meal.imageUrl,
          recipe_image_url: meal.recipe_image_url,
          recipeImageUrl: meal.recipeImageUrl,
          image_path: meal.image_path,
          imagePath: meal.imagePath,
          image: meal.image,
          photo: meal.photo,
          category: meal.category,
          category_name: meal.category_name,
          meal_type: meal.meal_type,
          mealType: meal.mealType,
          tags: meal.tags,
          description: meal.description,
        };
      });

      setPlan(loadedPlan);
      localStorage.setItem("smartKitchenMealPlan", JSON.stringify(loadedPlan));
    } catch (error) {
      console.error("Eroare load latest meal plan:", error);
      showToast("error", "Planul nu a putut fi încărcat.");
    }
  }

  async function handleReload() {
    await fetchRecipes();
    await loadLatestMealPlan();
    showToast("success", "Planul a fost reîncărcat.");
  }

  async function savePlan() {
    try {
      const storedUser =
        localStorage.getItem("smartKitchenUser") ||
        sessionStorage.getItem("smartKitchenUser");

      if (!storedUser) {
        showToast("error", "Utilizator neautentificat.");
        return;
      }

      const user = JSON.parse(storedUser);
      const meals = [];

      Object.entries(plan).forEach(([key, recipe]) => {
        const [date, mealType] = key.split("_");

        const recipeVersionId =
          recipe.recipeVersionId ||
          recipe.recipe_version_id ||
          recipe.recipeversionid;

        if (!recipeVersionId) return;

        meals.push({
          date,
          mealType: mealType.toUpperCase(),
          recipeVersionId,
          servingsNeeded: recipe.servingsNeeded || 1,
        });
      });

      if (meals.length === 0) {
        const confirmEmpty = window.confirm(
          "Planul este gol. Vrei să salvezi această modificare și să golești planul salvat în baza de date?"
        );

        if (!confirmEmpty) return;
      }

      const response = await fetch(`${API_BASE}/meal-plans`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenantId: user.tenantId,
          planName: "Plan săptămânal",
          startDate: days[0].date,
          endDate: days[6].date,
          meals,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Eroare backend:", data);
        showToast("error", "Eroare la salvarea planului.");
        return;
      }

      localStorage.setItem("smartKitchenMealPlan", JSON.stringify(plan));
      showToast("success", "Planul de mese a fost salvat cu succes.");
    } catch (error) {
      console.error("Eroare save meal plan:", error);
      showToast("error", "A apărut o eroare la salvare.");
    }
  }

  function clearPlan() {
    setShowClearModal(true);
  }

  function confirmClearPlan() {
    setPlan({});
    localStorage.removeItem("smartKitchenMealPlan");
    setShowClearModal(false);
    showToast("success", "Planul a fost golit în ecranul curent.");
  }

  function normalizeRecipeForPlan(recipe) {
    return {
      ...recipe,
      title: getRecipeTitle(recipe),
      name: getRecipeTitle(recipe),
      recipeVersionId:
        recipe.recipeVersionId ||
        recipe.recipe_version_id ||
        recipe.recipeversionid,
      recipe_version_id:
        recipe.recipeVersionId ||
        recipe.recipe_version_id ||
        recipe.recipeversionid,
      total_time_minutes:
        recipe.timeMinutes ||
        recipe.total_time_minutes ||
        (recipe.prepTime || 0) + (recipe.cookTime || 0),
      prep_time_minutes: recipe.prepTime || recipe.prep_time_minutes || 0,
      cook_time_minutes: recipe.cookTime || recipe.cook_time_minutes || 0,
      difficulty: getRecipeDifficulty(recipe),
      image_url: recipe.image_url,
      imageUrl: recipe.imageUrl,
      recipe_image_url: recipe.recipe_image_url,
      recipeImageUrl: recipe.recipeImageUrl,
      image_path: recipe.image_path,
      imagePath: recipe.imagePath,
      image: recipe.image,
      photo: recipe.photo,
      category: recipe.category,
      categories: recipe.categories,
      displayCategories: recipe.displayCategories,
      category_name: recipe.category_name,
      categoryName: recipe.categoryName,
      displayCategory: recipe.displayCategory,
      meal_type: recipe.meal_type,
      mealType: recipe.mealType,
      meal_types: recipe.meal_types,
      mealTypes: recipe.mealTypes,
      tags: recipe.tags,
      description: recipe.description,
    };
  }

  function assignRecipe(dayDate, mealKey, recipe) {
    const slotKey = `${dayDate}_${mealKey}`;

    setPlan((prev) => ({
      ...prev,
      [slotKey]: normalizeRecipeForPlan(recipe),
    }));

    setSelectedMeal(null);
  }

  function removeRecipe(dayDate, mealKey) {
    const slotKey = `${dayDate}_${mealKey}`;

    setPlan((prev) => {
      const copy = { ...prev };
      delete copy[slotKey];
      return copy;
    });
  }

  function getRecipeIdentity(recipe) {
    return String(
      recipe?.id ||
        recipe?.recipe_id ||
        recipe?.recipeVersionId ||
        recipe?.recipe_version_id ||
        recipe?.recipeversionid ||
        getRecipeTitle(recipe)
    );
  }

  function getRecipeTotalMinutes(recipe) {
    const total = Number(recipe?.timeMinutes || recipe?.total_time_minutes || 0);
    const prep = Number(recipe?.prepTime || recipe?.prep_time_minutes || 0);
    const cook = Number(recipe?.cookTime || recipe?.cook_time_minutes || 0);

    return total || prep + cook || 0;
  }

  function isWeekendDay(day) {
    const date = new Date(`${day.date}T00:00:00`);
    const weekDay = date.getDay();
    return weekDay === 0 || weekDay === 6;
  }

  function getTimeRuleForDay(day) {
    const isWeekend = isWeekendDay(day);

    if (isWeekend && generationRules.useWeekendTimeRule) {
      return {
        enabled: true,
        mode: generationRules.weekendTimeMode,
        minutes: Number(generationRules.weekendTimeMinutes || 0),
      };
    }

    if (!isWeekend && generationRules.useWeekdayTimeRule) {
      return {
        enabled: true,
        mode: generationRules.weekdayTimeMode,
        minutes: Number(generationRules.weekdayTimeMinutes || 0),
      };
    }

    return {
      enabled: false,
      mode: "average",
      minutes: 0,
    };
  }

  function getGeneratedDayTime(day, generated) {
    return mealTypes.reduce((sum, currentMeal) => {
      const existingRecipe = generated[`${day.date}_${currentMeal.key}`];
      return sum + getRecipeTotalMinutes(existingRecipe);
    }, 0);
  }

  function recipeFitsTimeRule(recipe, day, generated) {
    const rule = getTimeRuleForDay(day);

    if (!rule.enabled || !rule.minutes) {
      return true;
    }

    const recipeMinutes = getRecipeTotalMinutes(recipe);

    if (rule.mode === "max") {
      return recipeMinutes <= rule.minutes;
    }

    const maxDayTotal = rule.minutes * mealTypes.length;
    const currentDayTotal = getGeneratedDayTime(day, generated);

    return currentDayTotal + recipeMinutes <= maxDayTotal;
  }

  function recipeHasAvailableStock(recipe) {
    const stockPercent =
      recipe?.stockPercent ??
      recipe?.stock_percent ??
      recipe?.availableStockPercent ??
      recipe?.available_stock_percent ??
      recipe?.stockAvailabilityPercent ??
      recipe?.stock_availability_percent;

    if (stockPercent !== undefined && stockPercent !== null) {
      return Number(stockPercent) >= 100;
    }

    const canCook =
      recipe?.canCook ??
      recipe?.can_cook ??
      recipe?.canBeCooked ??
      recipe?.can_be_cooked ??
      recipe?.isCookable ??
      recipe?.is_cookable;

    if (canCook !== undefined && canCook !== null) {
      return canCook === true || canCook === "true" || Number(canCook) === 1;
    }

    return false;
  }

  function getIngredientDaysUntilExpiry(ingredient) {
    const directDays =
      ingredient?.daysUntilExpiry ??
      ingredient?.days_until_expiry ??
      ingredient?.daysToExpiry ??
      ingredient?.days_to_expiry ??
      ingredient?.days_left ??
      ingredient?.daysLeft;

    if (directDays !== undefined && directDays !== null) {
      const value = Number(directDays);
      return Number.isNaN(value) ? null : value;
    }

    const expiryDate =
      ingredient?.expiry_date ||
      ingredient?.expiryDate ||
      ingredient?.nearest_expiry_date ||
      ingredient?.nearestExpiryDate;

    if (!expiryDate) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(`${String(expiryDate).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(expiry.getTime())) return null;

    return Math.ceil((expiry.getTime() - today.getTime()) / 86400000);
  }

  function getExpiringSoonScore(recipe) {
    const ingredients = Array.isArray(recipe?.ingredients)
      ? recipe.ingredients
      : [];

    if (!ingredients.length) return 0;

    let score = 0;

    ingredients.forEach((ingredient) => {
      const days = getIngredientDaysUntilExpiry(ingredient);

      if (days === null || days < 0) return;

      if (days <= 1) score += 100;
      else if (days <= 3) score += 70;
      else if (days <= 7) score += 40;
      else if (days <= 14) score += 15;
    });

    return score;
  }

  function sortRecipesForGeneration(candidates, day = null) {
    const sorted = [...candidates];

    sorted.sort((a, b) => {
      if (generationRules.prioritizeExpiringSoon) {
        const expiryDiff = getExpiringSoonScore(b) - getExpiringSoonScore(a);
        if (expiryDiff !== 0) return expiryDiff;
      }

      if (generationRules.preferAvailableStock) {
        const aAvailable = recipeHasAvailableStock(a) ? 1 : 0;
        const bAvailable = recipeHasAvailableStock(b) ? 1 : 0;

        if (aAvailable !== bAvailable) {
          return bAvailable - aAvailable;
        }
      }

      const rule = day ? getTimeRuleForDay(day) : null;

      if (rule?.enabled && rule.mode === "average") {
        const timeDiff = getRecipeTotalMinutes(a) - getRecipeTotalMinutes(b);
        if (timeDiff !== 0) return timeDiff;
      }

      return getRecipeTitle(a).localeCompare(getRecipeTitle(b), "ro");
    });

    return sorted;
  }

  function getCandidatesForSlot(day, dayIndex, meal, generated, options = {}) {
    const {
      respectMealType = generationRules.respectMealType,
      avoidSameDayRepeat = generationRules.avoidSameDayRepeat,
      avoidConsecutiveDaysRepeat = generationRules.avoidConsecutiveDaysRepeat,
      respectTimeRules = true,
    } = options;

    let candidates = [...recipes];

    if (respectMealType) {
      candidates = candidates.filter((recipe) =>
        recipeMatchesMeal(recipe, meal.key)
      );
    }

    if (avoidSameDayRepeat) {
      const usedToday = new Set();

      mealTypes.forEach((currentMeal) => {
        const existingRecipe = generated[`${day.date}_${currentMeal.key}`];

        if (existingRecipe) {
          usedToday.add(getRecipeIdentity(existingRecipe));
        }
      });

      candidates = candidates.filter(
        (recipe) => !usedToday.has(getRecipeIdentity(recipe))
      );
    }

    if (avoidConsecutiveDaysRepeat && dayIndex > 0) {
      const previousDay = days[dayIndex - 1];

      const usedYesterday = new Set();

      mealTypes.forEach((currentMeal) => {
        const existingRecipe =
          generated[`${previousDay.date}_${currentMeal.key}`];

        if (existingRecipe) {
          usedYesterday.add(getRecipeIdentity(existingRecipe));
        }
      });

      candidates = candidates.filter(
        (recipe) => !usedYesterday.has(getRecipeIdentity(recipe))
      );
    }

    if (respectTimeRules) {
      candidates = candidates.filter((recipe) =>
        recipeFitsTimeRule(recipe, day, generated)
      );
    }

    return sortRecipesForGeneration(candidates, day);
  }

  function autoGeneratePlan() {
    if (!recipes.length) {
      showToast("error", "Nu există rețete disponibile pentru generare.");
      return;
    }

    const generated = {};
    let completedSlots = 0;
    const totalSlots = days.length * mealTypes.length;

    days.forEach((day, dayIndex) => {
      mealTypes.forEach((meal) => {
        let candidates = getCandidatesForSlot(day, dayIndex, meal, generated);

        if (!candidates.length && generationRules.forceFillRemaining) {
          candidates = getCandidatesForSlot(day, dayIndex, meal, generated, {
            respectMealType: generationRules.respectMealType,
            avoidSameDayRepeat: false,
            avoidConsecutiveDaysRepeat: false,
            respectTimeRules: true,
          });
        }

        if (!candidates.length && generationRules.forceFillRemaining) {
          candidates = getCandidatesForSlot(day, dayIndex, meal, generated, {
            respectMealType: generationRules.respectMealType,
            avoidSameDayRepeat: false,
            avoidConsecutiveDaysRepeat: false,
            respectTimeRules: false,
          });
        }

        if (!candidates.length && generationRules.forceFillRemaining) {
          candidates = sortRecipesForGeneration(recipes, day);
        }

        if (!candidates.length) return;

        const index = completedSlots % candidates.length;
        const recipe = candidates[index];

        generated[`${day.date}_${meal.key}`] = normalizeRecipeForPlan(recipe);
        completedSlots++;
      });
    });

    setPlan(generated);
    setShowGenerateModal(false);

    if (completedSlots === totalSlots) {
      showToast("success", "Planul a fost generat complet.");
      return;
    }

    showToast(
      "error",
      `Plan generat parțial: ${completedSlots} din ${totalSlots} mese completate. Adaugă rețete noi sau relaxează regulile.`
    );
  }

  const visibleRecipes = selectedMeal
    ? recipes.filter((recipe) => recipeMatchesMeal(recipe, selectedMeal.mealKey))
    : recipes;

  const plannedMealsCount = Object.keys(plan).length;

  const totalEstimatedTime = Object.values(plan).reduce((sum, recipe) => {
    const prep = Number(recipe.prep_time_minutes || recipe.prepTime || 0);
    const cook = Number(recipe.cook_time_minutes || recipe.cookTime || 0);
    const total = Number(recipe.total_time_minutes || recipe.timeMinutes || 0);

    return sum + (total || prep + cook);
  }, 0);

  const selectedSlot = selectedMeal
    ? `${selectedMeal.dayDate}_${selectedMeal.mealKey}`
    : null;

  return (
    <>
      <style>{`
        .meal-app-shell {
          display: flex;
          min-height: 100vh;
          background: #f3f8f5;
        }

        .meal-main-area {
          flex: 1;
          min-width: 0;
          height: 100vh;
          overflow-y: auto;
          background: linear-gradient(135deg, #f7faf8 0%, #eef7f1 100%);
        }

        .meal-page {
          min-height: 100vh;
          padding: 30px 32px;
          color: #071426;
          box-sizing: border-box;
        }

        .meal-hero {
          display: flex;
          justify-content: space-between;
          gap: 24px;
          align-items: center;
          padding: 24px 28px;
          border-radius: 28px;
          background: linear-gradient(135deg, #071426, #10233f);
          color: white;
          box-shadow: 0 18px 45px rgba(15, 23, 42, 0.18);
          margin-bottom: 20px;
        }

        .meal-eyebrow {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #8ff0bc;
          font-weight: 800;
          margin-bottom: 8px;
        }

        .meal-hero h1 {
          margin: 0;
          font-size: 34px;
          font-weight: 900;
        }

        .meal-hero p {
          margin: 8px 0 0;
          color: #dbeafe;
          max-width: 680px;
          line-height: 1.5;
        }

        .meal-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
          margin-bottom: 20px;
        }

        .meal-stat-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 17px;
          border-radius: 22px;
          background: white;
          border: 1px solid #dbe8e1;
          box-shadow: 0 12px 30px rgba(15, 23, 42, 0.06);
        }

        .meal-stat-card svg {
          color: #10b981;
        }

        .meal-stat-card strong {
          display: block;
          font-size: 22px;
        }

        .meal-stat-card span {
          color: #64748b;
          font-size: 13px;
          font-weight: 700;
        }

        .meal-stat-card.clickable {
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .meal-stat-card.clickable:hover {
          transform: translateY(-2px);
          border-color: #86efac;
        }

        .meal-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 330px;
          gap: 18px;
          align-items: start;
        }

        .planner-card,
        .recipe-picker {
          background: white;
          border-radius: 26px;
          border: 1px solid #dbe8e1;
          box-shadow: 0 14px 35px rgba(15, 23, 42, 0.07);
          padding: 20px;
        }

        .planner-card {
          overflow: hidden;
        }

        .meal-section-title {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 18px;
          align-items: start;
          margin-bottom: 6px;
        }

        .meal-section-title h2 {
          margin: 0;
          font-size: 22px;
        }

        .meal-section-title p {
          margin: 5px 0 0;
          color: #64748b;
        }

        .planner-save-top {
          display: flex;
          justify-content: flex-end;
          align-items: flex-start;
        }

        .planner-action-bar {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 10px;
          margin: -6px 0 12px;
          padding-right: 4px;
          flex-wrap: wrap;
        }

        .meal-btn {
          border: none;
          padding: 10px 14px;
          border-radius: 14px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }

        .meal-btn:hover {
          transform: translateY(-1px);
        }

        .meal-btn.primary {
          background: #10b981;
          color: white;
          padding-inline: 18px;
        }

        .meal-btn.success {
          background: #22c55e;
          color: white;
          padding-inline: 18px;
        }

        .meal-btn.secondary {
          background: #f1f5f9;
          color: #334155;
          border: 1px solid #dbe3ea;
        }

        .clear-plan-btn {
          border: none;
          background: #fff1f2;
          color: #e11d48;
          border-radius: 14px;
          padding: 10px 13px;
          font-weight: 800;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
        }

        .planner-grid {
          display: grid;
          grid-template-columns: repeat(7, 176px);
          gap: 12px;
          overflow-x: auto;
          overflow-y: hidden;
          padding-bottom: 12px;
          scrollbar-width: thin;
        }

        .planner-grid::-webkit-scrollbar {
          height: 9px;
        }

        .planner-grid::-webkit-scrollbar-track {
          background: #eef2f7;
          border-radius: 999px;
        }

        .planner-grid::-webkit-scrollbar-thumb {
          background: #bbf7d0;
          border-radius: 999px;
        }

        .planner-grid::-webkit-scrollbar-thumb:hover {
          background: #86efac;
        }

        .day-column {
          min-width: 176px;
          width: 176px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 10px;
          box-sizing: border-box;
        }

        .day-column.today {
          border-color: #86efac;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.08);
          background: linear-gradient(180deg, #f0fdf4, #f8fafc);
        }

        .day-header {
          height: 48px;
          margin-bottom: 10px;
        }

        .day-header strong {
          display: block;
          text-transform: capitalize;
          font-size: 14px;
        }

        .day-header span {
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
        }

        .today-badge {
          display: inline-flex;
          margin-top: 5px;
          padding: 3px 7px;
          border-radius: 999px;
          background: #dcfce7;
          color: #047857;
          font-size: 10px;
          font-weight: 900;
        }

        .meal-slot {
          height: 186px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 17px;
          padding: 9px;
          margin-bottom: 10px;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
        }

        .meal-slot:last-child {
          margin-bottom: 0;
        }

        .meal-slot-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          height: 24px;
          font-size: 12px;
          font-weight: 900;
          color: #0f766e;
          margin-bottom: 8px;
        }

        .mini-remove {
          border: none;
          background: #fee2e2;
          color: #dc2626;
          border-radius: 50%;
          width: 22px;
          height: 22px;
          cursor: pointer;
          font-weight: 900;
          flex-shrink: 0;
        }

        .planned-recipe {
          flex: 1;
          min-height: 0;
          background: #ecfdf5;
          border: 1px solid #bbf7d0;
          border-radius: 14px;
          padding: 7px;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
        }

        .planned-recipe-image {
          width: 100%;
          height: 72px;
          object-fit: cover;
          border-radius: 11px;
          margin-bottom: 7px;
          cursor: zoom-in;
          display: block;
          border: 1px solid rgba(16, 185, 129, 0.18);
          flex-shrink: 0;
        }

        .planned-recipe strong {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          font-size: 12px;
          line-height: 1.18;
          min-height: 42px;
        }

        .planned-recipe small {
          color: #047857;
          font-weight: 800;
          font-size: 11px;
          margin-top: auto;
        }

        .add-meal-btn {
          flex: 1;
          width: 100%;
          border: 1px dashed #86efac;
          background: #f0fdf4;
          color: #047857;
          border-radius: 13px;
          padding: 9px 6px;
          cursor: pointer;
          font-weight: 900;
          font-size: 12px;
          white-space: nowrap;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .add-meal-btn:hover {
          background: #dcfce7;
        }

        .recipe-picker {
          position: sticky;
          top: 20px;
          height: 835px;
          max-height: calc(100vh - 40px);
          display: flex;
          flex-direction: column;
        }

        .recipe-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          flex: 1;
          overflow-y: auto;
          padding-right: 4px;
        }

        .recipe-option {
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          border-radius: 16px;
          padding: 10px;
          text-align: left;
          display: grid;
          grid-template-columns: 64px 1fr 20px;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          transition: all 0.2s ease;
          width: 100%;
        }

        .recipe-option:hover {
          background: #ecfdf5;
          border-color: #86efac;
          transform: translateY(-1px);
        }

        .recipe-option-image {
          width: 64px;
          height: 54px;
          object-fit: cover;
          border-radius: 13px;
          cursor: zoom-in;
          border: 1px solid rgba(16, 185, 129, 0.18);
          background: #e2e8f0;
        }

        .recipe-option-placeholder {
          width: 64px;
          height: 54px;
          border-radius: 13px;
          background: #ecfdf5;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #10b981;
          border: 1px dashed #86efac;
        }

        .recipe-option strong {
          display: block;
          font-size: 13px;
          line-height: 1.25;
        }

        .recipe-option span {
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
        }

        .recipe-option svg {
          color: #10b981;
          flex-shrink: 0;
        }

        .empty-box {
          padding: 22px;
          border-radius: 18px;
          background: #f8fafc;
          border: 1px dashed #cbd5e1;
          color: #64748b;
          font-weight: 700;
          line-height: 1.4;
        }

        .selected-info {
          margin-top: 16px;
          padding: 13px;
          border-radius: 16px;
          background: #eff6ff;
          color: #1d4ed8;
          font-size: 13px;
        }

        .meal-image-zoom-overlay {
          position: fixed;
          inset: 0;
          background: rgba(2, 6, 23, 0.76);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 11000;
          padding: 28px;
          cursor: zoom-out;
        }

        .meal-image-zoom-box {
          position: relative;
          max-width: min(900px, 92vw);
          max-height: 86vh;
        }

        .meal-image-zoom-box img {
          max-width: 100%;
          max-height: 86vh;
          object-fit: contain;
          border-radius: 24px;
          box-shadow: 0 30px 90px rgba(0, 0, 0, 0.45);
          background: white;
        }

        .meal-image-zoom-close {
          position: absolute;
          top: -16px;
          right: -16px;
          width: 38px;
          height: 38px;
          border-radius: 999px;
          border: none;
          background: white;
          color: #0f172a;
          font-size: 22px;
          font-weight: 900;
          cursor: pointer;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        }

        .meal-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(2, 6, 23, 0.55);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
        }

        .meal-modal {
          width: 420px;
          max-width: calc(100vw - 32px);
          background: white;
          border-radius: 26px;
          padding: 26px;
          box-shadow: 0 30px 80px rgba(15, 23, 42, 0.35);
          border: 1px solid rgba(226, 232, 240, 0.9);
        }

        .meal-modal-icon {
          width: 48px;
          height: 48px;
          border-radius: 16px;
          background: #fff1f2;
          color: #e11d48;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
        }

        .meal-modal h3 {
          margin: 0;
          font-size: 22px;
          font-weight: 900;
          color: #0f172a;
        }

        .meal-modal p {
          margin: 10px 0 22px;
          color: #64748b;
          line-height: 1.5;
          font-weight: 600;
        }

        .meal-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 2px;
        }

        .modal-btn {
          border: none;
          border-radius: 14px;
          padding: 11px 15px;
          font-weight: 900;
          cursor: pointer;
        }

        .modal-btn.cancel {
          background: #f1f5f9;
          color: #334155;
        }

        .modal-btn.danger {
          background: #ef4444;
          color: white;
        }

        .meal-toast {
          position: fixed;
          top: 24px;
          right: 28px;
          z-index: 10000;
          min-width: 320px;
          max-width: 420px;
          padding: 16px 18px;
          border-radius: 18px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-weight: 800;
          box-shadow: 0 22px 55px rgba(15, 23, 42, 0.22);
          animation: toastSlideIn 0.25s ease;
        }

        .meal-toast.success {
          background: #ecfdf5;
          color: #047857;
          border: 1px solid #86efac;
        }

        .meal-toast.error {
          background: #fff1f2;
          color: #be123c;
          border: 1px solid #fecdd3;
        }

        .meal-toast-icon {
          width: 32px;
          height: 32px;
          border-radius: 999px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          flex-shrink: 0;
          font-weight: 900;
        }


        .generate-modal {
          width: 1100px;
          max-width: 96vw;
          max-height: 96vh;
          overflow-y: auto;
          padding: 16px 22px 12px;
        }

        .generate-modal .meal-modal-icon {
          width: 42px;
          height: 42px;
          border-radius: 14px;
          margin-bottom: 6px;
        }

        .generate-modal h3 {
          margin-bottom: 4px;
        }

        .generate-modal p {
          margin: 4px 0 10px;
        }

        .rules-list {
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin: 8px 0 10px;
        }

        .rules-list label {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 9px 12px;
          border-radius: 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          color: #334155;
          font-weight: 800;
          line-height: 1.35;
          cursor: pointer;
        }

        .rules-list input {
          margin-top: 3px;
          accent-color: #10b981;
        }

        .rules-list .force-rule {
          background: #fff7ed;
          border-color: #fed7aa;
          color: #9a3412;
        }

        .rule-option.active {
          background: #f0fdf4;
          border-color: #22c55e;
          box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.08);
          color: #065f46;
        }

        .rule-option.active strong,
        .rule-option.active span {
          color: #065f46;
        }

        .force-rule.active {
          background: #fff7ed;
          border-color: #fb923c;
          box-shadow: 0 0 0 3px rgba(251, 146, 60, 0.10);
          color: #9a3412;
        }

        .time-rule-card.active {
          background: #f0fdf4;
          border-color: #22c55e;
          box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.08);
        }

        .time-rule-card.active .time-rule-header {
          color: #065f46 !important;
        }


        .rules-group-title {
          margin: 4px 0 0;
          color: #0f766e;
          font-size: 13px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        .time-rules-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }

        .time-rule-card {
          padding: 9px 10px;
          border-radius: 16px;
          border: 1px solid #dbe8e1;
          background: #f8fafc;
        }

        .time-rule-header {
          padding: 0 !important;
          border: none !important;
          background: transparent !important;
          color: #334155 !important;
        }

        .time-rule-options {
          display: grid;
          grid-template-columns: 1fr;
          gap: 6px;
          margin-top: 8px;
          padding-left: 28px;
          align-items: flex-start;
        }

        .time-rule-options label {
          padding: 0 !important;
          border: none !important;
          background: transparent !important;
          color: #475569 !important;
          font-size: 13px;
          font-weight: 800;
        }

        .time-rule-options input:disabled,
        .time-input-row input:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .time-input-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 1px;
          color: #64748b;
          font-size: 13px;
          font-weight: 800;
        }

        .time-input-row input {
          width: 76px;
          max-width: 76px;
          border: 1px solid #cbd5e1;
          border-radius: 12px;
          padding: 7px 10px;
          box-sizing: border-box;
          font-weight: 900;
          color: #0f172a;
          background: white;
        }

        @media (max-width: 900px) {
          .generate-modal {
            width: calc(100vw - 24px);
          }

          .time-rules-grid {
            grid-template-columns: 1fr;
          }

          .time-rule-options {
            grid-template-columns: 1fr;
            padding-left: 28px;
          }
        }

        .modal-btn.success {
          background: #22c55e;
          color: white;
        }

        @keyframes toastSlideIn {
          from {
            opacity: 0;
            transform: translateY(-12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 1350px) {
          .meal-layout {
            grid-template-columns: 1fr;
          }

          .recipe-picker {
            position: static;
            height: 700px;
            max-height: none;
          }

          .planner-grid {
            overflow-x: auto;
            grid-template-columns: repeat(7, 176px);
          }
        }

        @media (max-width: 1200px) {
          .meal-stats {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 760px) {
          .meal-app-shell {
            flex-direction: column;
          }

          .meal-main-area {
            height: auto;
            min-height: 100vh;
          }

          .meal-page {
            padding: 18px;
          }

          .meal-hero {
            flex-direction: column;
            align-items: flex-start;
          }

          .meal-hero h1 {
            font-size: 28px;
          }

          .meal-stats {
            grid-template-columns: 1fr;
          }

          .meal-section-title {
            grid-template-columns: 1fr;
          }

          .planner-save-top {
            justify-content: flex-start;
          }

          .planner-action-bar {
            justify-content: flex-start;
          }

          .recipe-picker {
            height: 600px;
          }
        }
      `}</style>

      <div className="meal-app-shell">
        <HouseholdSidebar activePage="meal-plan" />

        <main className="meal-main-area">
          <div className="meal-page">
            <div className="meal-hero">
              <div>
                <div className="meal-eyebrow">
                  <CalendarDays size={18} />
                  Planificare inteligentă
                </div>

                <h1>Plan de mese</h1>

                <p>
                  Organizează mesele familiei pentru următoarele 7 zile, alege
                  rețete și pregătește rapid lista de cumpărături.
                </p>
              </div>
            </div>

            <div className="meal-stats">
              <div className="meal-stat-card">
                <Utensils size={22} />
                <div>
                  <strong>{plannedMealsCount}</strong>
                  <span>mese planificate</span>
                </div>
              </div>

              <div className="meal-stat-card">
                <ChefHat size={22} />
                <div>
                  <strong>{recipes.length}</strong>
                  <span>rețete disponibile</span>
                </div>
              </div>

              <div className="meal-stat-card">
                <Clock size={22} />
                <div>
                  <strong>{totalEstimatedTime}</strong>
                  <span>minute estimate</span>
                </div>
              </div>

              <div
                className="meal-stat-card clickable"
                onClick={() => navigate("/shopping-list")}
              >
                <ShoppingCart size={22} />
                <div>
                  <strong>Listă de cumpărături</strong>
                  <span>necesar plan vs stoc disponibil</span>
                </div>
              </div>
            </div>

            <div className="meal-layout">
              <section className="planner-card">
                <div className="meal-section-title">
                  <div>
                    <h2>Calendar săptămânal</h2>
                    <p>Alege câte o rețetă pentru fiecare masă.</p>
                  </div>

                  <div className="planner-save-top">
                    <button className="meal-btn success" onClick={savePlan}>
                      <Save size={17} />
                      Salvează
                    </button>
                  </div>
                </div>

                <div className="planner-action-bar">
                  <button
                    className="meal-btn primary"
                    onClick={() => setShowGenerateModal(true)}
                  >
                    <Sparkles size={17} />
                    Generează meniul automat
                  </button>

                  <button className="meal-btn secondary" onClick={handleReload}>
                    <RotateCcw size={17} />
                    Revino la ultimul plan salvat
                  </button>

                  <button className="clear-plan-btn" onClick={clearPlan}>
                    <Trash2 size={16} />
                    Golește planul curent afișat
                  </button>
                </div>

                <div className="planner-grid">
                  {days.map((day) => (
                    <div
                      className={`day-column ${day.isToday ? "today" : ""}`}
                      key={day.date}
                    >
                      <div className="day-header">
                        <strong>{day.dayName}</strong>
                        <span>{day.shortDate}</span>
                        {day.isToday && (
                          <div className="today-badge">Astăzi</div>
                        )}
                      </div>

                      {mealTypes.map((meal) => {
                        const slotKey = `${day.date}_${meal.key}`;
                        const recipe = findRecipeMatch(plan[slotKey]);
                        const imageUrl = getRecipeImage(recipe);

                        return (
                          <div className="meal-slot" key={meal.key}>
                            <div className="meal-slot-top">
                              <span>{meal.label}</span>

                              {recipe && (
                                <button
                                  className="mini-remove"
                                  onClick={() =>
                                    removeRecipe(day.date, meal.key)
                                  }
                                  title="Șterge rețeta"
                                >
                                  ×
                                </button>
                              )}
                            </div>

                            {recipe ? (
                              <div className="planned-recipe">
                                {imageUrl && (
                                  <img
                                    src={imageUrl}
                                    alt={getRecipeTitle(recipe)}
                                    className="planned-recipe-image"
                                    onClick={() =>
                                      setZoomImage({
                                        src: imageUrl,
                                        title: getRecipeTitle(recipe),
                                      })
                                    }
                                  />
                                )}

                                <strong>{getRecipeTitle(recipe)}</strong>

                                <small>{getRecipeTime(recipe)} min</small>
                              </div>
                            ) : (
                              <button
                                className="add-meal-btn"
                                onClick={() =>
                                  setSelectedMeal({
                                    dayDate: day.date,
                                    mealKey: meal.key,
                                    label: meal.label,
                                    dayName: day.dayName,
                                  })
                                }
                              >
                                + Adaugă rețetă
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </section>

              <aside className="recipe-picker">
                <div className="meal-section-title compact">
                  <div>
                    <h2>Rețete</h2>
                    <p>
                      {selectedMeal
                        ? `Alegi pentru ${selectedMeal.label}, ${selectedMeal.dayName}`
                        : "Toate rețetele disponibile"}
                    </p>
                  </div>
                </div>

                {loading ? (
                  <div className="empty-box">Se încarcă rețetele...</div>
                ) : recipes.length === 0 ? (
                  <div className="empty-box">
                    Nu există rețete disponibile momentan.
                  </div>
                ) : visibleRecipes.length === 0 ? (
                  <div className="empty-box">
                    Nu există rețete potrivite pentru această masă.
                  </div>
                ) : (
                  <div className="recipe-list">
                    {visibleRecipes.map((recipe) => {
                      const imageUrl = getRecipeImage(recipe);

                      return (
                        <button
                          className="recipe-option"
                          key={recipe.recipeVersionId || recipe.id}
                          onClick={() => {
                            if (!selectedMeal) {
                              showToast(
                                "error",
                                "Alege mai întâi un slot din calendar."
                              );
                              return;
                            }

                            assignRecipe(
                              selectedMeal.dayDate,
                              selectedMeal.mealKey,
                              recipe
                            );
                          }}
                        >
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={getRecipeTitle(recipe)}
                              className="recipe-option-image"
                              onClick={(e) => {
                                e.stopPropagation();
                                setZoomImage({
                                  src: imageUrl,
                                  title: getRecipeTitle(recipe),
                                });
                              }}
                            />
                          ) : (
                            <div className="recipe-option-placeholder">
                              <ChefHat size={20} />
                            </div>
                          )}

                          <div>
                            <strong>{getRecipeTitle(recipe)}</strong>

                            <span>
                              {getRecipeTime(recipe)} min ·{" "}
                              {getRecipeDifficulty(recipe)}
                            </span>
                          </div>

                          <ChefHat size={18} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedSlot && plan[selectedSlot] && (
                  <div className="selected-info">
                    Rețetă selectată:{" "}
                    <strong>{getRecipeTitle(plan[selectedSlot])}</strong>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </main>
      </div>

      {zoomImage && (
        <div
          className="meal-image-zoom-overlay"
          onClick={() => setZoomImage(null)}
        >
          <div
            className="meal-image-zoom-box"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="meal-image-zoom-close"
              onClick={() => setZoomImage(null)}
            >
              ×
            </button>

            <img src={zoomImage.src} alt={zoomImage.title} />
          </div>
        </div>
      )}



      {showGenerateModal && (
        <div className="meal-modal-overlay">
          <div className="meal-modal generate-modal">
            <div className="meal-modal-icon">
              <Sparkles size={24} />
            </div>

            <h3>Generează automat meniul zilnic pentru următoarea săptămână</h3>

            <p>
              Alege regulile după care Smart Kitchen va completa calendarul de mese.
              Pentru regulile de timp poți alege între limită maximă per rețetă
              sau medie zilnică per rețetă. Dacă nu există suficiente rețete
              care să acopere regulile, sloturile care nu respectă regulile
              rămân necompletate.
            </p>

            <div className="rules-list">
              <div className="rules-group-title">Reguli de bază</div>

              <label
                className={`rule-option ${
                  generationRules.respectMealType ? "active" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={generationRules.respectMealType}
                  onChange={(e) =>
                    setGenerationRules((prev) => ({
                      ...prev,
                      respectMealType: e.target.checked,
                    }))
                  }
                />
                Respectă tipul mesei: Mic dejun / Prânz / Cină
              </label>

              <label
                className={`rule-option ${
                  generationRules.avoidSameDayRepeat ? "active" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={generationRules.avoidSameDayRepeat}
                  onChange={(e) =>
                    setGenerationRules((prev) => ({
                      ...prev,
                      avoidSameDayRepeat: e.target.checked,
                    }))
                  }
                />
                Nu repeta aceeași rețetă în aceeași zi
              </label>

              <label
                className={`rule-option ${
                  generationRules.avoidConsecutiveDaysRepeat ? "active" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={generationRules.avoidConsecutiveDaysRepeat}
                  onChange={(e) =>
                    setGenerationRules((prev) => ({
                      ...prev,
                      avoidConsecutiveDaysRepeat: e.target.checked,
                    }))
                  }
                />
                Nu repeta aceeași rețetă în zile consecutive
              </label>

              <label
                className={`rule-option ${
                  generationRules.preferAvailableStock ? "active" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={generationRules.preferAvailableStock}
                  onChange={(e) =>
                    setGenerationRules((prev) => ({
                      ...prev,
                      preferAvailableStock: e.target.checked,
                    }))
                  }
                />
                Prioritizează rețetele cu stoc disponibil
              </label>

              <div className="rules-group-title">Reguli avansate</div>

              <label
                className={`rule-option ${
                  generationRules.prioritizeExpiringSoon ? "active" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={generationRules.prioritizeExpiringSoon}
                  onChange={(e) =>
                    setGenerationRules((prev) => ({
                      ...prev,
                      prioritizeExpiringSoon: e.target.checked,
                    }))
                  }
                />
                Consumă prioritar ingredientele care expiră curând
              </label>

              <div className="time-rules-grid">
              <div
                className={`time-rule-card ${
                  generationRules.useWeekdayTimeRule ? "active" : ""
                }`}
              >
                <label className="time-rule-header">
                  <input
                    type="checkbox"
                    checked={generationRules.useWeekdayTimeRule}
                    onChange={(e) =>
                      setGenerationRules((prev) => ({
                        ...prev,
                        useWeekdayTimeRule: e.target.checked,
                      }))
                    }
                  />
                  Planificare după timp pentru zile lucrătoare
                </label>

                <div className="time-rule-options">
                  <label>
                    <input
                      type="radio"
                      name="weekdayTimeMode"
                      checked={generationRules.weekdayTimeMode === "max"}
                      onChange={() =>
                        setGenerationRules((prev) => ({
                          ...prev,
                          weekdayTimeMode: "max",
                        }))
                      }
                      disabled={!generationRules.useWeekdayTimeRule}
                    />
                    Timp maxim per rețetă
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="weekdayTimeMode"
                      checked={generationRules.weekdayTimeMode === "average"}
                      onChange={() =>
                        setGenerationRules((prev) => ({
                          ...prev,
                          weekdayTimeMode: "average",
                        }))
                      }
                      disabled={!generationRules.useWeekdayTimeRule}
                    />
                    Timp mediu / rețetă / zi
                  </label>

                  <div className="time-input-row">
                    <input
                      type="number"
                      min="1"
                      value={generationRules.weekdayTimeMinutes}
                      onChange={(e) =>
                        setGenerationRules((prev) => ({
                          ...prev,
                          weekdayTimeMinutes: e.target.value,
                        }))
                      }
                      disabled={!generationRules.useWeekdayTimeRule}
                    />
                    <span>minute</span>
                  </div>
                </div>
              </div>

              <div
                className={`time-rule-card ${
                  generationRules.useWeekendTimeRule ? "active" : ""
                }`}
              >
                <label className="time-rule-header">
                  <input
                    type="checkbox"
                    checked={generationRules.useWeekendTimeRule}
                    onChange={(e) =>
                      setGenerationRules((prev) => ({
                        ...prev,
                        useWeekendTimeRule: e.target.checked,
                      }))
                    }
                  />
                  Planificare după timp pentru weekend
                </label>

                <div className="time-rule-options">
                  <label>
                    <input
                      type="radio"
                      name="weekendTimeMode"
                      checked={generationRules.weekendTimeMode === "max"}
                      onChange={() =>
                        setGenerationRules((prev) => ({
                          ...prev,
                          weekendTimeMode: "max",
                        }))
                      }
                      disabled={!generationRules.useWeekendTimeRule}
                    />
                    Timp maxim per rețetă
                  </label>

                  <label>
                    <input
                      type="radio"
                      name="weekendTimeMode"
                      checked={generationRules.weekendTimeMode === "average"}
                      onChange={() =>
                        setGenerationRules((prev) => ({
                          ...prev,
                          weekendTimeMode: "average",
                        }))
                      }
                      disabled={!generationRules.useWeekendTimeRule}
                    />
                    Timp mediu / rețetă / zi
                  </label>

                  <div className="time-input-row">
                    <input
                      type="number"
                      min="1"
                      value={generationRules.weekendTimeMinutes}
                      onChange={(e) =>
                        setGenerationRules((prev) => ({
                          ...prev,
                          weekendTimeMinutes: e.target.value,
                        }))
                      }
                      disabled={!generationRules.useWeekendTimeRule}
                    />
                    <span>minute</span>
                  </div>
                </div>
              </div>

              </div>

              <div className="rules-group-title">Comportament la lipsa rețetelor</div>

              <label
                className={`force-rule ${
                  generationRules.forceFillRemaining ? "active" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={generationRules.forceFillRemaining}
                  onChange={(e) =>
                    setGenerationRules((prev) => ({
                      ...prev,
                      forceFillRemaining: e.target.checked,
                    }))
                  }
                />
                Completează sloturile rămase chiar dacă nu respectă toate
                regulile
              </label>
            </div>

            <div className="meal-modal-actions">
              <button
                className="modal-btn cancel"
                onClick={() => setShowGenerateModal(false)}
              >
                Anulează
              </button>

              <button className="modal-btn success" onClick={autoGeneratePlan}>
                Generează planul
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearModal && (
        <div className="meal-modal-overlay">
          <div className="meal-modal">
            <div className="meal-modal-icon">
              <Trash2 size={24} />
            </div>

            <h3>Golești planul de mese?</h3>

            <p>
              Mesele vor fi eliminate din calendarul curent. Planul salvat în
              baza de date rămâne intact până apeși din nou pe „Salvează”.
            </p>

            <div className="meal-modal-actions">
              <button
                className="modal-btn cancel"
                onClick={() => setShowClearModal(false)}
              >
                Anulează
              </button>

              <button className="modal-btn danger" onClick={confirmClearPlan}>
                Golește planul
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`meal-toast ${toast.type}`}>
          <div className="meal-toast-icon">
            {toast.type === "success" ? "✓" : "!"}
          </div>

          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}