"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminApi";

interface Stats {
  usersCount: number;
  activeUsersCount: number;
  productsCount: number;
  lowStockCount: number;
  shopsCount: number;
  activeShopsCount: number;
  pendingShopsCount: number;
  salesToday: { count: number; total: number };
  salesAllTime: { count: number; total: number };
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<Stats>("/dashboard/stats")
      .then(setStats)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>لوحة التحكم</h1>
          <p>نظرة سريعة على قلم — المستخدمون، المنتجات، والمبيعات</p>
        </div>
      </div>

      {error && <div className="formError">{error}</div>}

      {stats && (
        <div className="kpiGrid">
          <div className="kpiCard">
            <div className="label">المستخدمون النشطون</div>
            <div className="value">{stats.activeUsersCount}</div>
            <div className="sub">من إجمالي {stats.usersCount}</div>
          </div>
          <div className="kpiCard">
            <div className="label">عدد المنتجات</div>
            <div className="value">{stats.productsCount}</div>
          </div>
          <div className={`kpiCard ${stats.lowStockCount > 0 ? "alert" : ""}`}>
            <div className="label">تنبيهات نقص المخزون</div>
            <div className="value">{stats.lowStockCount}</div>
          </div>
          <div className="kpiCard">
            <div className="label">المحلات النشطة</div>
            <div className="value">{stats.activeShopsCount}</div>
            <div className="sub">من إجمالي {stats.shopsCount}</div>
          </div>
          <div className={`kpiCard ${stats.pendingShopsCount > 0 ? "alert" : ""}`}>
            <div className="label">محلات بانتظار المراجعة</div>
            <div className="value">{stats.pendingShopsCount}</div>
          </div>
          <div className="kpiCard">
            <div className="label">مبيعات اليوم</div>
            <div className="value">{stats.salesToday.total.toFixed(2)} ر.ع</div>
            <div className="sub">{stats.salesToday.count} عملية</div>
          </div>
          <div className="kpiCard">
            <div className="label">إجمالي المبيعات</div>
            <div className="value">{stats.salesAllTime.total.toFixed(2)} ر.ع</div>
            <div className="sub">{stats.salesAllTime.count} عملية</div>
          </div>
        </div>
      )}
    </>
  );
}
