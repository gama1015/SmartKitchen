import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import "../styles/cooking-mode.css";

const USER_ID = "e22a871c-8355-426d-98b5-695537aac8de";

function formatDuration(seconds) {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;

  if (sec === 0) return `${min} min`;

  return `${min} min ${sec} sec`;
}

function playFinishSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const audioContext = new AudioContext();

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);

    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + 0.8
    );

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.8);
  } catch (error) {
    console.log("Sunetul nu a putut fi redat.", error);
  }
}

function buildCookingSteps(recipe) {
  if (!recipe?.steps || recipe.steps.length === 0) {
    return [
      {
        type: "Gătire",
        title: "Pasul 1",
        description:
          "Nu există pași de preparare definiți pentru această rețetă.",
        duration: 60,
      },
    ];
  }

  const totalTimeSeconds = Math.max(Number(recipe.timeMinutes || 1) * 60, 60);

  const stepDuration = Math.max(
    60,
    Math.round(totalTimeSeconds / recipe.steps.length)
  );

  return recipe.steps.map((step, index) => ({
    type:
      index === 0
        ? "Pregătire"
        : index === recipe.steps.length - 1
          ? "Finalizare"
          : "Gătire",
    title: `Pasul ${index + 1}`,
    description: step,
    duration: stepDuration,
  }));
}

export default function CookingMode() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const recipeId = searchParams.get("id");
  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  const mealTypeParam = searchParams.get("mealType");

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentStep, setCurrentStep] = useState(0);
  const [remainingTime, setRemainingTime] = useState(60);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const [favoriteRecipes, setFavoriteRecipes] = useState([]);

  useEffect(() => {
    async function loadRecipe() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("http://localhost:5000/recipes");

        if (!response.ok) {
          throw new Error("Nu s-au putut încărca rețetele din baza de date.");
        }

        const data = await response.json();

        const foundRecipe = data.find(
          (item) => String(item.id) === String(recipeId)
        );

        if (!foundRecipe) {
          throw new Error("Rețeta selectată nu a fost găsită.");
        }

        setRecipe(foundRecipe);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadRecipe();
  }, [recipeId]);

  useEffect(() => {
    async function loadFavorites() {
      try {
        const response = await fetch(
          `http://localhost:5000/favorites/${USER_ID}`
        );

        if (!response.ok) return;

        const data = await response.json();
        setFavoriteRecipes(data);
      } catch (error) {
        console.error("Eroare favorite:", error);
      }
    }

    loadFavorites();
  }, []);

  const cookingSteps = useMemo(() => {
    if (!recipe) return [];

    return buildCookingSteps(recipe);
  }, [recipe]);

  useEffect(() => {
    if (cookingSteps.length === 0) return;

    setCurrentStep(0);
    setRemainingTime(cookingSteps[0].duration);
    setIsRunning(false);
    setIsFinished(false);
  }, [recipeId, cookingSteps]);

  useEffect(() => {
    if (!isRunning || cookingSteps.length === 0) return;

    const interval = setInterval(() => {
      setRemainingTime((prevTime) => {
        if (prevTime > 1) {
          return prevTime - 1;
        }

        clearInterval(interval);
        setIsRunning(false);

        if (currentStep < cookingSteps.length - 1) {
          const nextStep = currentStep + 1;
          setCurrentStep(nextStep);
          return cookingSteps[nextStep].duration;
        }

        setIsFinished(true);
        playFinishSound();
        return 0;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, currentStep, cookingSteps]);

  async function toggleFavorite() {
    if (!recipe) return;

    const currentlyFavorite = favoriteRecipes.includes(recipe.id);

    try {
      if (currentlyFavorite) {
        await fetch("http://localhost:5000/favorites", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: USER_ID,
            recipeId: recipe.id,
          }),
        });

        setFavoriteRecipes(favoriteRecipes.filter((id) => id !== recipe.id));
      } else {
        await fetch("http://localhost:5000/favorites", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: USER_ID,
            recipeId: recipe.id,
          }),
        });

        setFavoriteRecipes([...favoriteRecipes, recipe.id]);
      }
    } catch (error) {
      console.error("Eroare favorite:", error);
    }
  }

  function goToStep(index) {
    setIsRunning(false);
    setIsFinished(false);
    setCurrentStep(index);
    setRemainingTime(cookingSteps[index].duration);
  }

 async function handleNextStep() {
  setIsRunning(false);

  if (currentStep < cookingSteps.length - 1) {
    const nextStep = currentStep + 1;
    setCurrentStep(nextStep);
    setRemainingTime(cookingSteps[nextStep].duration);
  } else {
    const saved = await saveCookedMeal();

    if (!saved) {
      return;
    }

    setIsFinished(true);
    setRemainingTime(0);
    playFinishSound();
  }
}

  function handlePreviousStep() {
    setIsRunning(false);
    setIsFinished(false);

    if (currentStep > 0) {
      const previousStep = currentStep - 1;
      setCurrentStep(previousStep);
      setRemainingTime(cookingSteps[previousStep].duration);
    }
  }

  function restartCooking() {
    setCurrentStep(0);
    setRemainingTime(cookingSteps[0].duration);
    setIsRunning(false);
    setIsFinished(false);
  }

 async function saveCookedMeal() {
  try {
    if (!user?.tenantId || !recipe?.id || !mealTypeParam) {
      return true;
    }

    const response = await fetch("http://localhost:5000/cooked-meals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenantId: user.tenantId,
        userId: user.id,
        recipeId: recipe.id,
        recipeVersionId: recipe.recipeVersionId || null,
        mealType: mealTypeParam,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      alert(
        data.details ||
          data.error ||
          "Nu s-a putut finaliza rețeta. Verifică stocurile."
      );

      return false;
    }

    return true;
  } catch (error) {
    console.error("Eroare salvare cooked meal:", error);
    alert("A apărut o eroare la finalizarea rețetei.");
    return false;
  }
}

  if (loading) {
    return (
      <section className="cooking-mode">
        <div className="finish-card">
          <h2>Se încarcă rețeta...</h2>
        </div>
      </section>
    );
  }

  if (error || !recipe) {
    return (
      <section className="cooking-mode">
        <div className="finish-card">
          <h2>Eroare</h2>
          <p>{error || "Rețeta nu există."}</p>

          <button className="primary" onClick={() => navigate("/recipes")}>
            Înapoi la rețete
          </button>
        </div>
      </section>
    );
  }

  const activeStep = cookingSteps[currentStep];
  const isFavorite = favoriteRecipes.includes(recipe.id);

  const totalDuration = cookingSteps.reduce(
    (total, step) => total + step.duration,
    0
  );

  const completedBeforeCurrentStep = cookingSteps
    .slice(0, currentStep)
    .reduce((total, step) => total + step.duration, 0);

  const elapsedInCurrentStep = activeStep.duration - remainingTime;

  const totalElapsed = isFinished
    ? totalDuration
    : completedBeforeCurrentStep + elapsedInCurrentStep;

  const progress = Math.round((totalElapsed / totalDuration) * 100);

  const remainingMinutes = Math.floor(remainingTime / 60);
  const remainingSeconds = remainingTime % 60;

  return (
    <section className="cooking-mode">
      <div className="cooking-top">
        <div className="cooking-header">
          <button className="back-btn" onClick={() => navigate("/recipes")}>
            ← Înapoi la rețete
          </button>

          <div className="recipe-info">
            <span className="recipe-category">
              {(recipe.displayCategories || recipe.categories || []).join(
                " / "
              )}
            </span>

            <h1>{recipe.displayName}</h1>

            <div className="recipe-meta">
              <div>
                <span>⏱️ Timp</span>
                <strong>{recipe.timeMinutes} min</strong>
              </div>

              <div>
                <span>👥 Porții</span>
                <strong>{recipe.servings}</strong>
              </div>

              <div>
                <span>🔥 Dificultate</span>
                <strong>{recipe.displayDifficulty}</strong>
              </div>
            </div>
          </div>
        </div>

        <img
          src={recipe.image}
          alt={recipe.displayName}
          className="cooking-hero-image"
        />
      </div>

      <div className="progress-area">
        <div className="progress-info">
          <span>
            {isFinished
              ? "Rețetă finalizată"
              : `Pasul ${currentStep + 1} din ${cookingSteps.length}`}
          </span>

          <span>{progress}%</span>
        </div>

        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="cooking-layout">
        <aside className="steps-timeline">
          {cookingSteps.map((step, index) => (
            <div
              key={index}
              className={`timeline-step ${index === currentStep && !isFinished ? "active" : ""
                } ${index < currentStep || isFinished ? "done" : ""}`}
              onClick={() => goToStep(index)}
            >
              <div className="step-dot">
                {index < currentStep || isFinished ? "✓" : index + 1}
              </div>

              <div>
                <strong>{step.description}</strong>
                <small>{formatDuration(step.duration)}</small>
              </div>
            </div>
          ))}
        </aside>

        <main className="active-step-card">
          {isFinished ? (
            <div className="finish-card">
              <span className="step-type">Finalizat</span>

              <h2>Rețeta este gata 🎉</h2>

              <p>
                Ai terminat toți pașii pentru {recipe.displayName}. Poftă bună!
              </p>

             <div className="cooking-actions final-actions">
  <button className="primary" onClick={restartCooking}>
    Gătește din nou
  </button>

  {mealTypeParam && (
    <button
      className="primary"
      onClick={() =>
        navigate("/household-dashboard#today-menu")
      }
    >
      Înapoi la meniul zilei
    </button>
  )}

  <button
    className={`favorite-finish-btn ${
      isFavorite ? "favorite-active" : ""
    }`}
    onClick={toggleFavorite}
  >
    <span className="favorite-finish-icon">
      {isFavorite ? "❤️" : "🤍"}
    </span>

    <span>
      {isFavorite ? "În favorite" : "Adaugă la favorite"}
    </span>
  </button>
</div>
            </div>
          ) : (
            <>
              <span className="step-type">{activeStep.type}</span>

              <h2>{activeStep.title}</h2>

              <p>{activeStep.description}</p>

              <div className={`timer-box ${isRunning ? "timer-running" : ""}`}>
                <span>Timp rămas pentru acest pas</span>

                <div className="timer-display">
                  <div className="timer-number-group">
                    <span className="time-value">
                      {String(remainingMinutes).padStart(2, "0")}
                    </span>

                    <span className="time-separator">:</span>

                    <span className="time-value">
                      {String(remainingSeconds).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="time-labels">
                    <span>min</span>
                    <span>sec</span>
                  </div>
                </div>
              </div>

              <div className="cooking-actions">
                <button
                  onClick={handlePreviousStep}
                  disabled={currentStep === 0}
                >
                  Pas anterior
                </button>

                <button
                  className={`primary cooking-btn ${isRunning ? "pause" : "start"
                    }`}
                  onClick={() => setIsRunning((prev) => !prev)}
                >
                  {isRunning ? "⏸ Pauză" : "▶ Start cooking"}
                </button>

                <button onClick={handleNextStep}>
                  {currentStep === cookingSteps.length - 1
                    ? "Finalizează"
                    : "Pas următor"}
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    </section>
  );
}