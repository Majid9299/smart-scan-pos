"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAllSales, type SaleRecord } from "@/lib/db";
import { getLastSyncInfo } from "@/lib/sync";
import { getCameraPermissionState, isRecognitionModelCached } from "@/lib/deviceStatus";
import { getToken } from "@/lib/adminApi";
import {
  getTaxInfo,
  setTaxInfo,
  getRegistrationInfo,
  setRegistrationInfo,
  type TaxInfo,
  type RegistrationInfo,
} from "@/lib/localProfile";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:3001";

type ProfileKind = "unit" | "individual";

interface Product {
  barcode: string;
  name: string;
  price: number;
  category: string | null;
  stock_qty: number;
  low_stock_threshold: number;
  status: string;
}

const UNIT_TABS = [
  { key: "inventory", label: "المخزون" },
  { key: "balance", label: "الرصيد المالي" },
  { key: "tax", label: "الضريبة" },
  { key: "registration", label: "التسجيل" },
  { key: "sales", label: "سجل المبيعات" },
  { key: "status", label: "حالة الوحدة" },
] as const;

const INDIVIDUAL_TABS = [
  { key: "inventory", label: "المخزون" },
  { key: "balance", label: "الرصيد المالي" },
  { key: "tax", label: "الضريبة" },
  { key: "registration", label: "التسجيل" },
  { key: "sales", label: "سجل المبيعات" },
  { key: "dispensed", label: "سجل الترشيد" },
] as const;

type TabKey = (typeof UNIT_TABS)[number]["key"] | (typeof INDIVIDUAL_TABS)[number]["key"];

export default function UnitProfilePage() {
  const [kind, setKind] = useState<ProfileKind>("unit");
  const [tab, setTab] = useState<TabKey>("inventory");
  const [products, setProducts] = useState<Product[]>([]);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [adminHref, setAdminHref] = useState("/admin/login");

  useEffect(() => {
    setAdminHref(getToken() ? "/admin" : "/admin/login");
  }, []);

  useEffect(() => {
    fetch(`${BACKEND_URL}/products`)
      .then((r) => r.json())
      .then(setProducts)
      .catch(() => setProductsError("تعذر الاتصال بالسيرفر المركزي — يعرض آخر بيانات محلية إن وجدت"));
    getAllSales().then(setSales);
  }, []);

  const tabs = kind === "unit" ? UNIT_TABS : INDIVIDUAL_TABS;

  return (
    <main className="page unitPage">
      <header>
        <div className="headerRow">
          <h1>صفحة {kind === "unit" ? "الوحدة" : "الفرد"}</h1>
          <div style={{ display: "flex", gap: 12 }}>
            <Link href="/" className="navLink">
              الماسح
            </Link>
            <Link href={adminHref} className="navLink">
              ↗ الأدمن
            </Link>
          </div>
        </div>
        <div className="kindToggle">
          <button className={kind === "unit" ? "active" : ""} onClick={() => setKind("unit")}>
            وحدة بيع
          </button>
          <button
            className={kind === "individual" ? "active" : ""}
            onClick={() => setKind("individual")}
          >
            فرد مرشِد
          </button>
        </div>
      </header>

      <div className="tabBar">
        {tabs.map((t) => (
          <button key={t.key} className={tab === t.key ? "active" : ""} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="tabPanel">
        {tab === "inventory" && <InventoryTab products={products} error={productsError} />}
        {tab === "balance" && <BalanceTab sales={sales} />}
        {tab === "tax" && <TaxTab />}
        {tab === "registration" && <RegistrationTab />}
        {tab === "sales" && <SalesTab sales={sales} />}
        {tab === "status" && <StatusTab />}
        {tab === "dispensed" && <DispensedTab sales={sales} />}
      </div>
    </main>
  );
}

function InventoryTab({ products, error }: { products: Product[]; error: string | null }) {
  if (error) return <p className="formError">{error}</p>;
  if (products.length === 0) return <p className="empty">لا توجد منتجات مسجّلة</p>;
  return (
    <div className="adminTableWrap">
      <table className="adminTable">
        <thead>
          <tr>
            <th>المنتج</th>
            <th>الفئة</th>
            <th>السعر</th>
            <th>الكمية المتبقية</th>
            <th>الحالة</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const low = p.stock_qty <= p.low_stock_threshold;
            return (
              <tr key={p.barcode}>
                <td>{p.name}</td>
                <td>{p.category ?? "—"}</td>
                <td>{p.price.toFixed(2)} ر.ع</td>
                <td>
                  <span className={`pill ${low ? "warn" : "ok"}`}>{p.stock_qty}</span>
                </td>
                <td>{p.status === "available" ? "متوفر" : p.status}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function BalanceTab({ sales }: { sales: SaleRecord[] }) {
  const total = sales.reduce((sum, s) => sum + s.price * s.quantity, 0);
  const synced = sales.filter((s) => s.synced).reduce((sum, s) => sum + s.price * s.quantity, 0);
  const pending = total - synced;

  return (
    <div>
      <p className="formNote">
        لا يوجد بعد نموذج توزيع أرباح آلي بين الأطراف الأربعة (راجع القسم 3 من الملحق التقني) — هذا
        رقم إجمالي المبيعات المسجّلة من هذا الجهاز فقط، وليس رصيداً مالياً مستحقاً فعلياً.
      </p>
      <div className="kpiGrid">
        <div className="kpiCard">
          <div className="label">إجمالي المبيعات المسجّلة (هذا الجهاز)</div>
          <div className="value">{total.toFixed(2)} ر.ع</div>
        </div>
        <div className="kpiCard">
          <div className="label">تمت مزامنته مع المركز</div>
          <div className="value">{synced.toFixed(2)} ر.ع</div>
        </div>
        <div className={`kpiCard ${pending > 0 ? "alert" : ""}`}>
          <div className="label">بانتظار المزامنة</div>
          <div className="value">{pending.toFixed(2)} ر.ع</div>
        </div>
      </div>
    </div>
  );
}

function TaxTab() {
  const [info, setInfo] = useState<TaxInfo>({ vatNumber: "", vatRate: "", vatRegistered: false });
  const [saved, setSaved] = useState(false);

  useEffect(() => setInfo(getTaxInfo()), []);

  function save() {
    setTaxInfo(info);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="modalBox" style={{ maxWidth: 420, padding: 20 }}>
      <p className="formNote">
        لا يوجد نظام فوترة ضريبية مربوط بعد — هذه الحقول تُحفظ محلياً على هذا الجهاز فقط للعرض.
      </p>
      <div className="formField">
        <label>الرقم الضريبي (VAT)</label>
        <input value={info.vatNumber} onChange={(e) => setInfo({ ...info, vatNumber: e.target.value })} />
      </div>
      <div className="formField">
        <label>نسبة الضريبة المطبقة على الفاتورة (%)</label>
        <input value={info.vatRate} onChange={(e) => setInfo({ ...info, vatRate: e.target.value })} />
      </div>
      <div className="formField">
        <label>
          <input
            type="checkbox"
            checked={info.vatRegistered}
            onChange={(e) => setInfo({ ...info, vatRegistered: e.target.checked })}
            style={{ width: "auto", marginLeft: 6 }}
          />
          مسجّل ضريبياً
        </label>
      </div>
      <div className="formActions">
        {saved && <span className="formNote">تم الحفظ محلياً</span>}
        <button className="btn primary" onClick={save}>
          حفظ
        </button>
      </div>
    </div>
  );
}

function RegistrationTab() {
  const [info, setInfo] = useState<RegistrationInfo>({
    commercialRegNumber: "",
    contractDate: "",
    complianceStatus: "under_review",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => setInfo(getRegistrationInfo()), []);

  function save() {
    setRegistrationInfo(info);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="modalBox" style={{ maxWidth: 420, padding: 20 }}>
      <p className="formNote">
        لا يوجد نظام عقود/امتثال مربوط بعد — هذه الحقول تُحفظ محلياً على هذا الجهاز فقط للعرض.
      </p>
      <div className="formField">
        <label>رقم السجل التجاري</label>
        <input
          value={info.commercialRegNumber}
          onChange={(e) => setInfo({ ...info, commercialRegNumber: e.target.value })}
        />
      </div>
      <div className="formField">
        <label>تاريخ توقيع اتفاقية استضافة الوحدة</label>
        <input
          type="date"
          value={info.contractDate}
          onChange={(e) => setInfo({ ...info, contractDate: e.target.value })}
        />
      </div>
      <div className="formField">
        <label>حالة المطابقة</label>
        <select
          value={info.complianceStatus}
          onChange={(e) =>
            setInfo({ ...info, complianceStatus: e.target.value as RegistrationInfo["complianceStatus"] })
          }
        >
          <option value="active">نشط</option>
          <option value="under_review">قيد المراجعة</option>
        </select>
      </div>
      <div className="formActions">
        {saved && <span className="formNote">تم الحفظ محلياً</span>}
        <button className="btn primary" onClick={save}>
          حفظ
        </button>
      </div>
    </div>
  );
}

function SalesTab({ sales }: { sales: SaleRecord[] }) {
  const sorted = [...sales].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50);
  if (sorted.length === 0) return <p className="empty">لا توجد مبيعات مسجّلة بعد</p>;
  return (
    <div className="adminTableWrap">
      <table className="adminTable">
        <thead>
          <tr>
            <th>الوقت</th>
            <th>المنتج</th>
            <th>الكمية</th>
            <th>الإجمالي</th>
            <th>الحالة</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr key={s.id}>
              <td>{new Date(s.createdAt).toLocaleString("ar")}</td>
              <td>{s.productName}</td>
              <td>{s.quantity}</td>
              <td>{(s.price * s.quantity).toFixed(2)} ر.ع</td>
              <td>
                <span className={`pill ${s.synced ? "ok" : "warn"}`}>
                  {s.synced ? "مزامَن" : "بالانتظار"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DispensedTab({ sales }: { sales: SaleRecord[] }) {
  const byProduct = new Map<string, number>();
  for (const s of sales) {
    byProduct.set(s.productName, (byProduct.get(s.productName) ?? 0) + s.quantity);
  }
  const rows = Array.from(byProduct.entries()).sort((a, b) => b[1] - a[1]);
  if (rows.length === 0) return <p className="empty">لا يوجد ترشيد مسجّل بعد</p>;
  return (
    <div className="adminTableWrap">
      <table className="adminTable">
        <thead>
          <tr>
            <th>المنتج</th>
            <th>إجمالي الكمية المرشَدة</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, qty]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{qty}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusTab() {
  const [online, setOnline] = useState(true);
  const [camera, setCamera] = useState("unknown");
  const [modelCached, setModelCached] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<string | null>(null);
  const [lastSuccess, setLastSuccess] = useState<string | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    getCameraPermissionState().then(setCamera);
    isRecognitionModelCached().then(setModelCached);
    const info = getLastSyncInfo();
    setLastAttempt(info.lastAttempt);
    setLastSuccess(info.lastSuccess);
  }, []);

  const cameraLabel: Record<string, string> = {
    granted: "مسموح",
    denied: "مرفوض",
    prompt: "لم يُطلب بعد",
    unknown: "غير معروف (المتصفح لا يدعم الفحص)",
  };

  return (
    <div className="kpiGrid">
      <div className="kpiCard">
        <div className="label">الاتصال بالإنترنت</div>
        <div className="value">{online ? "متصل" : "غير متصل"}</div>
      </div>
      <div className="kpiCard">
        <div className="label">إذن الكاميرا</div>
        <div className="value" style={{ fontSize: "1rem" }}>
          {cameraLabel[camera] ?? camera}
        </div>
      </div>
      <div className={`kpiCard ${modelCached ? "" : "alert"}`}>
        <div className="label">نموذج الذكاء الاصطناعي</div>
        <div className="value" style={{ fontSize: "1rem" }}>
          {modelCached ? "محفوظ محلياً — يعمل دون إنترنت" : "لم يُحمَّل بعد على هذا الجهاز"}
        </div>
      </div>
      <div className="kpiCard">
        <div className="label">آخر محاولة مزامنة</div>
        <div className="value" style={{ fontSize: "0.95rem" }}>
          {lastAttempt ? new Date(lastAttempt).toLocaleString("ar") : "لم تتم بعد"}
        </div>
      </div>
      <div className="kpiCard">
        <div className="label">آخر مزامنة ناجحة</div>
        <div className="value" style={{ fontSize: "0.95rem" }}>
          {lastSuccess ? new Date(lastSuccess).toLocaleString("ar") : "لم تتم بعد"}
        </div>
      </div>
    </div>
  );
}
