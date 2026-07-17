"use client";

import { useEffect, useState } from "react";
import { adminFetch, ApiError, getCurrentUser, type AdminUser, type Role, type UserStatus } from "@/lib/adminApi";
import { ROLE_LABELS, STATUS_LABELS, STATUS_COLORS } from "@/lib/adminLabels";
import Modal from "@/components/admin/Modal";

const ASSIGNABLE_ROLES: Role[] = ["super_admin", "admin", "support", "external", "viewer"];

interface FormState {
  id?: number;
  fullName: string;
  email: string;
  role: Role;
  status: UserStatus;
  internalNotes: string;
}

const EMPTY_FORM: FormState = {
  fullName: "",
  email: "",
  role: "viewer",
  status: "active",
  internalNotes: "",
};

export default function AdminUsersPage() {
  const me = getCurrentUser();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter) params.set("status", statusFilter);
      const data = await adminFetch<AdminUser[]>(`/users?${params.toString()}`);
      setUsers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تحميل المستخدمين");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, statusFilter]);

  function openCreate() {
    setForm({ ...EMPTY_FORM });
    setFormError(null);
    setTempPassword(null);
  }

  function openEdit(u: AdminUser) {
    setForm({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      role: u.role,
      status: u.status,
      internalNotes: u.internal_notes ?? "",
    });
    setFormError(null);
    setTempPassword(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFormError(null);
    try {
      if (form.id) {
        await adminFetch(`/users/${form.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            fullName: form.fullName,
            role: form.role,
            status: form.status,
            internalNotes: form.internalNotes,
          }),
        });
        setForm(null);
      } else {
        const created = await adminFetch<AdminUser & { tempPassword?: string }>("/users", {
          method: "POST",
          body: JSON.stringify({
            fullName: form.fullName,
            email: form.email,
            role: form.role,
            internalNotes: form.internalNotes,
          }),
        });
        if (created.tempPassword) {
          setTempPassword(created.tempPassword);
        } else {
          setForm(null);
        }
      }
      load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(u: AdminUser) {
    const next: UserStatus = u.status === "active" ? "suspended" : "active";
    try {
      await adminFetch(`/users/${u.id}`, { method: "PATCH", body: JSON.stringify({ status: next }) });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تحديث الحالة");
    }
  }

  async function removeUser(u: AdminUser) {
    if (!confirm(`حذف المستخدم ${u.full_name}؟ لا يمكن التراجع.`)) return;
    try {
      await adminFetch(`/users/${u.id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر الحذف");
    }
  }

  async function resetPassword(u: AdminUser) {
    try {
      const res = await adminFetch<{ tempPassword: string }>(`/users/${u.id}/reset-password`, {
        method: "POST",
      });
      alert(`كلمة المرور المؤقتة لـ ${u.email}:\n${res.tempPassword}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر إعادة تعيين كلمة المرور");
    }
  }

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>المستخدمون</h1>
          <p>إدارة حسابات الوصول للوحة الأدمن وأدوارها</p>
        </div>
        <button className="btn primary" onClick={openCreate}>
          + مستخدم جديد
        </button>
      </div>

      <div className="adminToolbar">
        <input
          placeholder="بحث بالاسم أو البريد..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
        />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">كل الأدوار</option>
          {ASSIGNABLE_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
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
              <th>الاسم</th>
              <th>البريد الإلكتروني</th>
              <th>الدور</th>
              <th>الحالة</th>
              <th>آخر دخول</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.full_name}</td>
                <td>{u.email}</td>
                <td>{ROLE_LABELS[u.role]}</td>
                <td>
                  <span className={`pill ${STATUS_COLORS[u.status]}`}>{STATUS_LABELS[u.status]}</span>
                </td>
                <td>{u.last_login_at ? new Date(u.last_login_at).toLocaleString("ar") : "—"}</td>
                <td>
                  <div className="rowActions">
                    <button className="btn" onClick={() => openEdit(u)}>
                      تعديل
                    </button>
                    <button className="btn" onClick={() => toggleStatus(u)}>
                      {u.status === "active" ? "تجميد" : "تفعيل"}
                    </button>
                    <button className="btn" onClick={() => resetPassword(u)}>
                      إعادة تعيين كلمة المرور
                    </button>
                    {u.id !== me?.id && (
                      <button className="btn danger" onClick={() => removeUser(u)}>
                        حذف
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && users.length === 0 && <div className="adminEmpty">لا يوجد مستخدمون مطابقون</div>}
      </div>

      {form && (
        <Modal title={form.id ? "تعديل مستخدم" : "مستخدم جديد"} onClose={() => setForm(null)}>
          {tempPassword ? (
            <>
              <div className="formNote">
                تم إنشاء الحساب. كلمة المرور المؤقتة (شاركها مع المستخدم مرة واحدة فقط):
                <br />
                <strong>{tempPassword}</strong>
              </div>
              <div className="formActions">
                <button className="btn primary" onClick={() => setForm(null)}>
                  تم
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleSave}>
              {formError && <div className="formError">{formError}</div>}
              <div className="formField">
                <label>الاسم الكامل</label>
                <input
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="formField">
                <label>البريد الإلكتروني</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  disabled={!!form.id}
                />
              </div>
              <div className="formField">
                <label>الدور</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
              {form.id && (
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
              )}
              <div className="formField">
                <label>ملاحظات إدارية داخلية (لا يراها المستخدم)</label>
                <textarea
                  rows={2}
                  value={form.internalNotes}
                  onChange={(e) => setForm({ ...form, internalNotes: e.target.value })}
                />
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
          )}
        </Modal>
      )}
    </>
  );
}
