"use client";

import { useState } from "react";
import { adminFetch, ApiError, getCurrentUser } from "@/lib/adminApi";
import { ROLE_LABELS } from "@/lib/adminLabels";

export default function AdminSettingsPage() {
  const me = getCurrentUser();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (newPassword !== confirmPassword) {
      setError("كلمة المرور الجديدة غير متطابقة مع التأكيد");
      return;
    }
    setSaving(true);
    try {
      await adminFetch("/users/me/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تغيير كلمة المرور");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>الإعدادات</h1>
          <p>إعدادات حسابك الشخصي في لوحة أدمن قلم</p>
        </div>
      </div>

      <div className="kpiCard" style={{ maxWidth: 420, marginBottom: 20 }}>
        <div className="label">الحساب الحالي</div>
        <div className="value" style={{ fontSize: "1.1rem" }}>
          {me?.full_name}
        </div>
        <div className="sub">
          {me?.email} — {me ? ROLE_LABELS[me.role] : ""}
        </div>
      </div>

      <div className="modalBox" style={{ maxWidth: 380, padding: 20 }}>
        <h2>تغيير كلمة المرور</h2>
        <form onSubmit={handleSubmit}>
          {error && <div className="formError">{error}</div>}
          {success && <div className="formNote">تم تغيير كلمة المرور بنجاح</div>}
          <div className="formField">
            <label>كلمة المرور الحالية</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="formField">
            <label>كلمة المرور الجديدة</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
          <div className="formField">
            <label>تأكيد كلمة المرور الجديدة</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
          <div className="formActions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "جارٍ الحفظ..." : "حفظ"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
