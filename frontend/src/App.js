import React, { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import SmartKitchenPublicHome from "./pages/PublicHome";
import Login from "./pages/Login";
import Register from "./pages/Register";
import HouseholdDashboard from "./pages/HouseholdDashboard";
import WhatCanICook from "./pages/WhatCanICook";
import Recipes from "./pages/Recipes";
import CookingMode from "./pages/CookingMode";
import CreateRecipe from "./pages/CreateRecipe";
import MealPlan from "./pages/MealPlan";
import Stocks from "./pages/Stocks";
import ShoppingList from "./pages/ShoppingList";
import Features from "./pages/Features";
import HowItWorks from "./pages/HowItWorks";
import Solutions from "./pages/Solutions";
import About from "./pages/About";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";

function ProtectedRoute({ children }) {
  const user =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  const [stockItems, setStockItems] = useState([]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SmartKitchenPublicHome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/household-dashboard"
          element={
            <ProtectedRoute>
              <HouseholdDashboard
                stockItems={stockItems}
                setStockItems={setStockItems}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/cook"
          element={
            <ProtectedRoute>
              <WhatCanICook stockItems={stockItems} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recipes"
          element={
            <ProtectedRoute>
              <Recipes stockItems={stockItems} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/meal-plan"
          element={
            <ProtectedRoute>
              <MealPlan stockItems={stockItems} />
            </ProtectedRoute>
          }
        />

        <Route
  path="/events/:id"
  element={
    <ProtectedRoute>
      <EventDetails />
    </ProtectedRoute>
  }
/>

        <Route
  path="/events"
  element={
    <ProtectedRoute>
      <Events />
    </ProtectedRoute>
  }
/>

        <Route
          path="/stocks"
          element={
            <ProtectedRoute>
              <Stocks />
            </ProtectedRoute>
          }
        />

        <Route
          path="/cooking-mode"
          element={
            <ProtectedRoute>
              <CookingMode />
            </ProtectedRoute>
          }
        />

        <Route
          path="/create-recipe"
          element={
            <ProtectedRoute>
              <CreateRecipe />
            </ProtectedRoute>
          }
        />

        <Route
          path="/shopping-list"
          element={
            <ProtectedRoute>
              <ShoppingList />
            </ProtectedRoute>
          }
        />

        <Route path="/features" element={<Features />} />
<Route path="/how-it-works" element={<HowItWorks />} />
<Route path="/solutions" element={<Solutions />} />
<Route path="/about" element={<About />} />


        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;