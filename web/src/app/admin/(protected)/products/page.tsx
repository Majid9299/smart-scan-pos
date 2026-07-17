"use client";

import { useEffect, useState } from "react";
import { adminFetch, ApiError, getCurrentUser } from "@/lib/adminApi";
import Modal from "@/components/admin/Modal";

interface Product {
  barcode: string;
  name: string;
  price: number;
  category: string | null;
  subcategory: string | null;
  unit: string;
  cost_price: number | null;
  stock_qty: number;
  low_stock_threshold: number;
  status: "available" | "unavailable" | "discontinued";
  source: string | null;
  updated_at: string | null;
}

interface FormState {
  isNew: boolean;
  barcode: string;
  name: string;
  price: string;
  category: string;
  subcategory: string;
  unit: string;
  costPrice: string;
  stockQty: string;
  lowStockThreshold: string;
  status: Product["status"];
  source: string;
}

function emptyForm(): FormState {
  return {
    isNew: true,
    barcode: "",
    name: "",
    price: "",
    category: "",
    subcategory: "",
    unit: "قطعة",
    costPrice: "",
    stockQty: "0",
    lowStockThreshold: "0",
    status: "available",
    source: "",
  };
}

export default function AdminProductsPage() {
  const me = getCurrentUser();
  const canDelete = me?.role === "super_admin" || me?.role === "admin";
  const canChangePrice = canDelete;

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (lowStockOnly) params.set("lowStockOnly", "true");
      const data = await adminFetch<Product[]>(`/products?${params.toString()}`);
      setProducts(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تحميل المنتجات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lowStockOnly]);

  function openCreate() {
    setForm(emptyForm());
    setFormError(null);
  }

  function openEdit(p: Product) {
    setForm({
      isNew: false,
      barcode: p.barcode,
      name: p.name,
      price: String(p.price),
      category: p.category ?? "",
      subcategory: p.subcategory ?? "",
      unit: p.unit,
      costPrice: p.cost_price != null ? String(p.cost_price) : "",
      stockQty: String(p.stock_qty),
      lowStockThreshold: String(p.low_stock_threshold),
      status: p.status,
      source: p.source ?? "",
    });
    setFormError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        barcode: form.barcode,
        name: form.name,
        price: Number(form.price),
        category: form.category || null,
        subcategory: form.subcategory || null,
        unit: form.unit || "قطعة",
        costPrice: form.costPrice ? Number(form.costPrice) : null,
        stockQty: Number(form.stockQty),
        lowStockThreshold: Number(form.lowStockThreshold),
        status: form.status,
        source: form.source || null,
      };
      if (form.isNew) {
        await adminFetch("/products", { method: "POST", body: JSON.stringify(payload) });
      } else {
        await adminFetch(`/products/${form.barcode}`, {
          method: "PATCH",
          body: JSON.stringify({ ...payload, barcode: undefined }),
        });
      }
      setForm(null);
      load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(p: Product) {
    if (!confirm(`حذف المنتج "${p.name}"؟`)) return;
    try {
      await adminFetch(`/products/${p.barcode}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر الحذف");
    }
  }

  async function quickAdjust(p: Product, delta: number) {
    try {
      await adminFetch(`/products/${p.barcode}/adjust-stock`, {
        method: "POST",
        body: JSON.stringify({ delta }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تحديث المخزون");
    }
  }

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>المنتجات</h1>
          <p>كتالوج المنتجات، الأسعار، والمخزون المستخدم في نقاط البيع</p>
        </div>
        <button className="btn primary" onClick={openCreate}>
          + منتج جديد
        </button>
      </div>

      <div className="adminToolbar">
        <input
          placeholder="بحث بالاسم أو الباركود..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.85rem" }}>
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          نقص المخزون فقط
        </label>
        <button className="btn" onClick={load}>
          تحديث
        </button>
      </div>

      {error && <div className="formError">{error}</div>}

      <div className="adminTableWrap">
        <table className="adminTable">
          <thead>
            <tr>
              <th>الباركود</th>
              <th>الاسم</th>
              <th>الفئة</th>
              <th>السعر</th>
              <th>المخزون</th>
              <th>الحالة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const low = p.stock_qty <= p.low_stock_threshold;
              return (
                <tr key={p.barcode}>
                  <td>{p.barcode}</td>
                  <td>{p.name}</td>
                  <td>{p.category ?? "—"}</td>
                  <td>{p.price.toFixed(2)} ر.ع</td>
                  <td>
                    <span className={`pill ${low ? "warn" : "ok"}`}>{p.stock_qty}</span>
                  </td>
                  <td>{p.status === "available" ? "متوفر" : p.status === "unavailable" ? "غير متوفر" : "متوقف"}</td>
                  <td>
                    <div className="rowActions">
                      <button className="btn" onClick={() => quickAdjust(p, 1)} title="زيادة">
                        +١
                      </button>
                      <button className="btn" onClick={() => quickAdjust(p, -1)} title="نقصان">
                        −١
                      </button>
                      <button className="btn" onClick={() => openEdit(p)}>
                        تعديل
                      </button>
                      {canDelete && (
                        <button className="btn danger" onClick={() => removeProduct(p)}>
                          حذف
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && products.length === 0 && <div className="adminEmpty">لا توجد منتجات مطابقة</div>}
      </div>

      {form && (
        <Modal title={form.isNew ? "منتج جديد" : "تعديل منتج"} onClose={() => setForm(null)}>
          <form onSubmit={handleSave}>
            {formError && <div className="formError">{formError}</div>}
            <div className="formField">
              <label>الباركود</label>
              <input
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                required
                disabled={!form.isNew}
              />
            </div>
            <div className="formField">
              <label>اسم المنتج</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="formField">
              <label>السعر (ر.ع)</label>
              <input
                type="number"
                step="0.001"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
                disabled={!canChangePrice}
              />
            </div>
            <div className="formField">
              <label>الفئة الرئيسية</label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div className="formField">
              <label>الفئة الفرعية</label>
              <input
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
              />
            </div>
            <div className="formField">
              <label>الوحدة</label>
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            </div>
            <div className="formField">
              <label>الكمية المتوفرة</label>
              <input
                type="number"
                value={form.stockQty}
                onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
              />
            </div>
            <div className="formField">
              <label>حد تنبيه نقص المخزون</label>
              <input
                type="number"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              />
            </div>
            <div className="formField">
              <label>الحالة</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Product["status"] })}
              >
                <option value="available">متوفر</option>
                <option value="unavailable">غير متوفر</option>
                <option value="discontinued">متوقف</option>
              </select>
            </div>
            <div className="formField">
              <label>المصدر / المورّد (اختياري)</label>
              <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
            </div>
            <div className="formActions">
              <button type="button" className="btn" onClick={() => setForm(null)}>
                إلغاء
              </button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "جارٍ الحفظ..." : "حفظ"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
