"use client";

import { useEffect, useState } from "react";
import { adminFetch, ApiError } from "@/lib/adminApi";

interface ShopEarnings {
  shopId: number;
  shopName: string;
  ownerName: string;
  deviceId: string;
  revenueSharePercent: number;
  salesCount: number;
  totalSales: number;
  companyEarnings: number;
  shopNet: number;
}

interface WalletSummary {
  totalSalesAllShops: number;
  totalCompanyEarnings: number;
  totalShopNet: number;
  companyEarningsToday: number;
  unassignedSales: { count: number; total: number };
  shops: ShopEarnings[];
}

function omr(value: number) {
  return `${value.toFixed(3)} ر.ع`;
}

export default function AdminWalletPage() {
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<WalletSummary>("/wallet/summary")
      .then(setSummary)
      .catch((err) => setError(err instanceof ApiError ? err.message : "تعذر تحميل المحفظة"));
  }, []);

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>محفظة قلم</h1>
          <p>أرباح الشركة من نسبة كل محل، والصافي المستحق لكل محل</p>
        </div>
      </div>

      {error && <div className="formError">{error}</div>}

      {summary && (
        <>
          <div className="kpiGrid">
            <div className="kpiCard">
              <div className="label">أرباح قلم (الإجمالي)</div>
              <div className="value">{omr(summary.totalCompanyEarnings)}</div>
            </div>
            <div className="kpiCard">
              <div className="label">أرباح قلم اليوم</div>
              <div className="value">{omr(summary.companyEarningsToday)}</div>
            </div>
            <div className="kpiCard">
              <div className="label">إجمالي مبيعات المحلات</div>
              <div className="value">{omr(summary.totalSalesAllShops)}</div>
            </div>
            <div className="kpiCard">
              <div className="label">صافي المحلات مجتمعة</div>
              <div className="value">{omr(summary.totalShopNet)}</div>
            </div>
          </div>

          {summary.unassignedSales.count > 0 && (
            <div className="formError">
              فيه {summary.unassignedSales.count} عملية بيع بقيمة{" "}
              {omr(summary.unassignedSales.total)} من وحدات (Device ID) غير مربوطة بأي محل
              مسجّل — تحقّق من معرّف الوحدة في صفحة المحلات حتى تُحتسب ضمن أرباح قلم
            </div>
          )}

          <div className="adminTableWrap">
            <table className="adminTable">
              <thead>
                <tr>
                  <th>المحل</th>
                  <th>المالك</th>
                  <th>نسبة الأرباح</th>
                  <th>عدد المبيعات</th>
                  <th>إجمالي المبيعات</th>
                  <th>أرباح قلم</th>
                  <th>صافي المحل</th>
                </tr>
              </thead>
              <tbody>
                {summary.shops.map((s) => (
                  <tr key={s.shopId}>
                    <td>{s.shopName}</td>
                    <td>{s.ownerName}</td>
                    <td>{s.revenueSharePercent}%</td>
                    <td>{s.salesCount}</td>
                    <td>{omr(s.totalSales)}</td>
                    <td>{omr(s.companyEarnings)}</td>
                    <td>{omr(s.shopNet)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {summary.shops.length === 0 && (
              <div className="adminEmpty">
                ما فيه محل مربوط بوحدة (Device ID) بعد — اربط الوحدة من صفحة المحلات حتى تظهر
                أرباحه هنا
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
