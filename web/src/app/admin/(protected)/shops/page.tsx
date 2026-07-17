"use client";

import { useEffect, useState } from "react";
import { adminFetch, ApiError, getCurrentUser, type UserStatus } from "@/lib/adminApi";
import { STATUS_LABELS, STATUS_COLORS } from "@/lib/adminLabels";
import Modal from "@/components/admin/Modal";

interface Shop {
  id: number;
  name: string;
  owner_name: string;
  phone: string | null;
  location: string | null;
  device_id: string | null;
  revenue_share_percent: number;
  status: UserStatus;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
}

interface FormState {
  isNew: boolean;
  id?: number;
  name: string;
  ownerName: string;
  phone: string;
  location: string;
  deviceId: string;
  revenueSharePercent: string;
  status: UserStatus;
  notes: string;
}

function emptyForm(): FormState {
  return {
    isNew: true,
    name: "",
    ownerName: "",
    phone: "",
    location: "",
    deviceId: "",
    revenueSharePercent: "10",
    status: "pending_review",
    notes: "",
  };
}

export default function AdminShopsPage() {
  const me = getCurrentUser();
  const canWrite = me?.role === "super_admin" || me?.role === "admin";

  const [shops, setShops] = useState<Shop[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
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
      if (statusFilter) params.set("status", statusFilter);
      const data = await adminFetch<Shop[]>(`/shops?${params.toString()}`);
      setShops(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تحميل المحلات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  function openCreate() {
    setForm(emptyForm());
    setFormError(null);
  }

  function openEdit(s: Shop) {
    setForm({
      isNew: false,
      id: s.id,
      name: s.name,
      ownerName: s.owner_name,
      phone: s.phone ?? "",
      location: s.location ?? "",
      deviceId: s.device_id ?? "",
      revenueSharePercent: String(s.revenue_share_percent),
      status: s.status,
      notes: s.notes ?? "",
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
        name: form.name,
        ownerName: form.ownerName,
        phone: form.phone || null,
        location: form.location || null,
        deviceId: form.deviceId || null,
        revenueSharePercent: Number(form.revenueSharePercent),
        status: form.status,
        notes: form.notes || null,
      };
      if (form.isNew) {
        await adminFetch("/shops", { method: "POST", body: JSON.stringify(payload) });
      } else {
        await adminFetch(`/shops/${form.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      }
      setForm(null);
      load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function removeShop(s: Shop) {
    if (!confirm(`حذف محل "${s.name}"؟`)) return;
    try {
      await adminFetch(`/shops/${s.id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر الحذف");
    }
  }

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>المحلات</h1>
          <p>المحلات المشتركة في قلم — الوحدة المرتبطة، نسبة الأرباح، وحالة كل محل</p>
        </div>
        {canWrite && (
          <button className="btn primary" onClick={openCreate}>
            + محل جديد
          </button>
        )}
      </div>

      <div className="adminToolbar">
        <input
          placeholder="بحث بالاسم أو المالك أو رقم الجوال..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">كل الحالات</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="btn" onClick={load}>
          تحديث
        </button>
      </div>

      {error && <div className="formError">{error}</div>}

      <div className="adminTableWrap">
        <table className="adminTable">
          <thead>
            <tr>
              <th>اسم المحل</th>
              <th>المالك</th>
              <th>الجوال</th>
              <th>الموقع</th>
              <th>الوحدة</th>
              <th>نسبة الأرباح</th>
              <th>الحالة</th>
              {canWrite && <th>إجراءات</th>}
            </tr>
          </thead>
          <tbody>
            {shops.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.owner_name}</td>
                <td>{s.phone ?? "—"}</td>
                <td>{s.location ?? "—"}</td>
                <td>{s.device_id ?? "—"}</td>
                <td>{s.revenue_share_percent}%</td>
                <td>
                  <span className={`pill ${STATUS_COLORS[s.status]}`}>{STATUS_LABELS[s.status]}</span>
                </td>
                {canWrite && (
                  <td>
                    <div className="rowActions">
                      <button className="btn" onClick={() => openEdit(s)}>
                        تعديل
                      </button>
                      <button className="btn danger" onClick={() => removeShop(s)}>
                        حذف
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && shops.length === 0 && <div className="adminEmpty">لا توجد محلات مطابقة</div>}
      </div>

      {form && (
        <Modal title={form.isNew ? "محل جديد" : "تعديل محل"} onClose={() => setForm(null)}>
          <form onSubmit={handleSave}>
            {formError && <div className="formError">{formError}</div>}
            <div className="formField">
              <label>اسم المحل</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="formField">
              <label>اسم المالك</label>
              <input
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                required
              />
            </div>
            <div className="formField">
              <label>رقم الجوال (واتساب)</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="formField">
              <label>الموقع</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="formField">
              <label>معرّف الوحدة (Device ID)</label>
              <input
                value={form.deviceId}
                onChange={(e) => setForm({ ...form, deviceId: e.target.value })}
              />
            </div>
            <div className="formField">
              <label>نسبة الأرباح (%)</label>
              <input
                type="number"
                step="0.1"
                value={form.revenueSharePercent}
                onChange={(e) => setForm({ ...form, revenueSharePercent: e.target.value })}
              />
            </div>
            <div className="formField">
              <label>الحالة</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as UserStatus })}
              >
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="formField">
              <label>ملاحظات إدارية</label>
              <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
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
