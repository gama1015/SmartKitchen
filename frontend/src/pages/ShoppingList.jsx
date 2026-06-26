import React, { useEffect, useMemo, useState } from "react";
import HouseholdSidebar from "../components/HouseholdSidebar";
import {
  ShoppingCart,
  PackageCheck,
  AlertTriangle,
  CheckCircle2,
  Calculator,
} from "lucide-react";

const API_BASE = "http://localhost:5000";

export default function ShoppingList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const storedUser =
    localStorage.getItem("smartKitchenUser") ||
    sessionStorage.getItem("smartKitchenUser");

  const user = storedUser ? JSON.parse(storedUser) : null;

  useEffect(() => {
    loadShoppingList();
  }, []);

  async function loadShoppingList() {
    try {
      setLoading(true);

      if (!user?.tenantId) {
        console.error("TenantId lipsă pentru utilizator.");
        setItems([]);
        return;
      }

      const response = await fetch(
        `${API_BASE}/shopping-list/${user.tenantId}`
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("Eroare backend shopping list:", data);
        setItems([]);
        return;
      }

      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (error) {
      console.error("Eroare shopping list:", error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  const totalIngredients = items.length;

  const missingIngredients = items.filter(
    (i) => Number(i.missing_qty) > 0
  ).length;

  const sufficientIngredients = items.filter(
    (i) => Number(i.missing_qty) <= 0
  ).length;

  const estimatedCost = useMemo(() => {
    return items.reduce((sum, item) => {
      return sum + Number(item.estimated_line_cost_rounded || 0);
    }, 0);
  }, [items]);

  return (
    <>
      <style>{`
        .shopping-shell {
          display: flex;
          min-height: 100vh;
          background: #f3f8f5;
        }

        .shopping-main {
          flex: 1;
          min-width: 0;
          height: 100vh;
          overflow-y: auto;
          background: linear-gradient(135deg, #f7faf8 0%, #eef7f1 100%);
        }

        .shopping-page {
          padding: 30px 32px;
          color: #071426;
        }

        .shopping-hero {
          padding: 28px;
          border-radius: 28px;
          background: linear-gradient(135deg, #071426, #10233f);
          color: white;
          box-shadow: 0 18px 45px rgba(15, 23, 42, 0.18);
          margin-bottom: 22px;
        }

        .shopping-eyebrow {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #8ff0bc;
          font-weight: 800;
          margin-bottom: 8px;
        }

        .shopping-hero h1 {
          margin: 0;
          font-size: 34px;
          font-weight: 900;
        }

        .shopping-hero p {
          margin: 8px 0 0;
          color: #dbeafe;
          max-width: 760px;
          line-height: 1.5;
        }

        .shopping-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
          margin-bottom: 22px;
        }

        .shopping-stat-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 18px;
          border-radius: 22px;
          background: white;
          border: 1px solid #dbe8e1;
          box-shadow: 0 12px 30px rgba(15, 23, 42, 0.06);
        }

        .shopping-stat-card svg {
          color: #10b981;
        }

        .shopping-stat-card strong {
          display: block;
          font-size: 22px;
        }

        .shopping-stat-card span {
          color: #64748b;
          font-size: 13px;
          font-weight: 700;
        }

        .shopping-card {
          background: white;
          border-radius: 26px;
          border: 1px solid #dbe8e1;
          box-shadow: 0 14px 35px rgba(15, 23, 42, 0.07);
          padding: 22px;
        }

        .shopping-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
          margin-bottom: 18px;
        }

        .shopping-card-header h2 {
          margin: 0;
          font-size: 22px;
        }

        .shopping-card-header p {
          margin: 5px 0 0;
          color: #64748b;
          font-weight: 600;
        }

        .shopping-table-wrapper {
          overflow-x: auto;
        }

        .shopping-table {
          width: 100%;
          border-collapse: collapse;
        }

        .shopping-table th {
          text-align: left;
          padding: 14px;
          background: #f8fafc;
          color: #475569;
          font-size: 13px;
          border-bottom: 1px solid #e2e8f0;
        }

        .shopping-table td {
          padding: 14px;
          border-bottom: 1px solid #edf2f7;
          font-weight: 600;
        }

        .shopping-table tr:hover {
          background: #f8fffb;
        }

        .shopping-status {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 6px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 800;
        }

        .status-missing {
          background: #fee2e2;
          color: #dc2626;
        }

        .status-ok {
          background: #dcfce7;
          color: #16a34a;
        }

        .shopping-loading,
        .shopping-empty {
          padding: 40px;
          text-align: center;
          color: #64748b;
          font-weight: 700;
          border-radius: 18px;
          background: #f8fafc;
          border: 1px dashed #cbd5e1;
        }

        @media (max-width: 1200px) {
          .shopping-stats {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 760px) {
          .shopping-shell {
            flex-direction: column;
          }

          .shopping-main {
            height: auto;
          }

          .shopping-page {
            padding: 18px;
          }

          .shopping-stats {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="shopping-shell">
        <HouseholdSidebar activePage="shopping" />

        <main className="shopping-main">
          <div className="shopping-page">
            <div className="shopping-hero">
              <div className="shopping-eyebrow">
                <ShoppingCart size={18} />
                Necesar plan vs stoc disponibil
              </div>

              <h1>Listă de cumpărături</h1>

              <p>
                Lista este generată automat pe baza planului de mese și a
                stocului disponibil, astfel încât să cumperi doar ingredientele
                care lipsesc.
              </p>
            </div>

            <div className="shopping-stats">
              <div className="shopping-stat-card">
                <Calculator size={22} />
                <div>
                  <strong>{totalIngredients}</strong>
                  <span>ingrediente necesare</span>
                </div>
              </div>

              <div className="shopping-stat-card">
                <AlertTriangle size={22} />
                <div>
                  <strong>{missingIngredients}</strong>
                  <span>ingrediente lipsă</span>
                </div>
              </div>

              <div className="shopping-stat-card">
                <PackageCheck size={22} />
                <div>
                  <strong>{sufficientIngredients}</strong>
                  <span>suficiente în stoc</span>
                </div>
              </div>

              <div className="shopping-stat-card">
                <CheckCircle2 size={22} />
                <div>
                  <strong>{estimatedCost.toFixed(2)} RON</strong>
                  <span>cost estimat</span>
                </div>
              </div>
            </div>

            <section className="shopping-card">
              <div className="shopping-card-header">
                <div>
                  <h2>Ingrediente de cumpărat</h2>
                  <p>Necesar calculat automat pe baza planului de mese.</p>
                </div>
              </div>

              {loading ? (
                <div className="shopping-loading">
                  Se încarcă lista de cumpărături...
                </div>
              ) : items.length === 0 ? (
                <div className="shopping-empty">
                  Nu există ingrediente de afișat pentru planul curent.
                </div>
              ) : (
                <div className="shopping-table-wrapper">
                  <table className="shopping-table">
                    <thead>
                      <tr>
                        <th>Ingredient</th>
                        <th>Necesar</th>
                        <th>În stoc</th>
                        <th>De cumpărat</th>
                        <th>UM</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {items.map((item) => {
                        const missing = Number(item.missing_qty) > 0;

                        return (
                          <tr key={item.ingredient_id}>
                            <td>{item.ingredient_name}</td>
                            <td>{Number(item.required_qty).toFixed(2)}</td>
                            <td>{Number(item.current_stock).toFixed(2)}</td>
                            <td>
                              {Number(item.purchase_qty_rounded).toFixed(2)}
                            </td>
                            <td>{item.required_uom_code}</td>
                            <td>
                              <span
                                className={`shopping-status ${
                                  missing ? "status-missing" : "status-ok"
                                }`}
                              >
                                {missing ? "Lipsă" : "Suficient"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </>
  );
}