"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAllSales, type SaleRecord } from "@/lib/db";

interface DayGroup {
  date: string;
  sales: SaleRecord[];
  total: number;
}

function groupByDay(sales: SaleRecord[]): DayGroup[] {
  const map = new Map<string, SaleRecord[]>();
  for (const sale of sales) {
    const day = sale.createdAt.slice(0, 10);
    const list = map.get(day) ?? [];
    list.push(sale);
    map.set(day, list);
  }
  return Array.from(map.entries())
    .map(([date, list]) => ({
      date,
      sales: list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      total: list.reduce((sum, s) => sum + s.price * s.quantity, 0),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export default function HistoryPage() {
  const [groups, setGroups] = useState<DayGroup[]>([]);

  useEffect(() => {
    getAllSales().then((sales) => setGroups(groupByDay(sales)));
  }, []);

  return (
    <main className="page">
      <header>
        <div className="headerRow">
          <h1>سجل المبيعات</h1>
          <Link href="/" className="navLink">
            الماسح
          </Link>
        </div>
      </header>

      {groups.length === 0 && <p className="empty">لا توجد مبيعات مسجّلة بعد</p>}

      {groups.map((group) => (
        <section key={group.date} className="dayGroup">
          <div className="dayHeader">
            <strong>{group.date}</strong>
            <span>{group.total.toFixed(2)} ر.ع</span>
          </div>
          <ul>
            {group.sales.map((sale) => (
              <li key={sale.id}>
                <span>{sale.productName}</span>
                <span>× {sale.quantity}</span>
                <span>{(sale.price * sale.quantity).toFixed(2)} ر.ع</span>
                <span className={`syncBadge ${sale.synced ? "synced" : ""}`}>
                  {sale.synced ? "مزامَن" : "بالانتظار"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
