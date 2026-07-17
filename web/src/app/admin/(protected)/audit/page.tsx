"use client";

import { useEffect, useState } from "react";
import { adminFetch, ApiError } from "@/lib/adminApi";

interface AuditEntry {
  id: number;
  actor_id: number | null;
  actor_name: string;
  action: string;
  entity: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

const ACTION_LABELS: Record<string, string> = {
  login: "تسجيل دخول",
  create_user: "إنشاء مستخدم",
  update_user: "تعديل مستخدم",
  delete_user: "حذف مستخدم",
  reset_password: "إعادة تعيين كلمة مرور",
  change_own_password: "تغيير كلمة المرور الشخصية",
  create_product: "إضافة منتج",
  update_product: "تعديل منتج",
  delete_product: "حذف منتج",
  adjust_stock: "تعديل مخزون",
  import_products: "استيراد منتجات",
};

export default function AdminAuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [entity, setEntity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (entity) params.set("entity", entity);
      const data = await adminFetch<AuditEntry[]>(`/audit?${params.toString()}`);
      setEntries(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تحميل سجل الأنشطة");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>سجل الأنشطة</h1>
          <p>من فعل ماذا ومتى — لا يمكن حذف أو تعديل هذه السجلات</p>
        </div>
      </div>

      <div className="adminToolbar">
        <select value={entity} onChange={(e) => setEntity(e.target.value)}>
          <option value="">كل الأنواع</option>
          <option value="user">مستخدمون</option>
          <option value="product">منتجات</option>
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
              <th>الوقت</th>
              <th>المستخدم</th>
              <th>الإجراء</th>
              <th>العنصر</th>
              <th>تفاصيل</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td>{new Date(e.created_at).toLocaleString("ar")}</td>
                <td>{e.actor_name}</td>
                <td>{ACTION_LABELS[e.action] ?? e.action}</td>
                <td>
                  {e.entity}
                  {e.entity_id ? ` #${e.entity_id}` : ""}
                </td>
                <td>{e.details ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && entries.length === 0 && <div className="adminEmpty">لا يوجد نشاط مسجّل بعد</div>}
      </div>
    </>
  );
}
