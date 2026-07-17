"use client";

import { useEffect, useRef, useState } from "react";
import { adminFetch, ApiError } from "@/lib/adminApi";

interface WhatsappStatus {
  status: "disconnected" | "connecting" | "qr" | "connected";
  qrDataUrl: string | null;
  phoneNumber: string | null;
  stats: { sent: number; success: number; failed: number };
}

const STATUS_LABELS: Record<WhatsappStatus["status"], string> = {
  disconnected: "غير متصل",
  connecting: "جارٍ الاتصال...",
  qr: "امسح رمز QR للربط",
  connected: "متصل",
};

const STATUS_COLORS: Record<WhatsappStatus["status"], string> = {
  disconnected: "danger",
  connecting: "warn",
  qr: "warn",
  connected: "ok",
};

export default function AdminWhatsappPage() {
  const [data, setData] = useState<WhatsappStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function load() {
    try {
      const res = await adminFetch<WhatsappStatus>("/whatsapp/status");
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر تحميل حالة واتساب");
    }
  }

  useEffect(() => {
    load();
    intervalRef.current = setInterval(load, 3000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  async function handleLogout() {
    if (!confirm("فصل رقم واتساب المرتبط؟ سيتطلب مسح رمز QR من جديد.")) return;
    setLoggingOut(true);
    try {
      await adminFetch("/whatsapp/logout", { method: "POST" });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "تعذر الفصل");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <div className="adminPageHeader">
        <div>
          <h1>واتساب وإرسال رموز التحقق (OTP)</h1>
          <p>ربط رقم واتساب لإرسال رموز التحقق للمستخدمين — عبر Baileys، بدون واجهة Meta الرسمية</p>
        </div>
      </div>

      {error && <div className="formError">{error}</div>}

      {data && (
        <>
          <div className="kpiGrid">
            <div className="kpiCard">
              <div className="label">حالة الاتصال</div>
              <div className="value" style={{ fontSize: "1.1rem" }}>
                <span className={`pill ${STATUS_COLORS[data.status]}`}>
                  {STATUS_LABELS[data.status]}
                </span>
              </div>
              {data.phoneNumber && <div className="sub">الرقم المرتبط: {data.phoneNumber}</div>}
            </div>
            <div className="kpiCard">
              <div className="label">رموز تم إرسالها</div>
              <div className="value">{data.stats.sent}</div>
            </div>
            <div className="kpiCard">
              <div className="label">نجحت</div>
              <div className="value">{data.stats.success}</div>
            </div>
            <div className={`kpiCard ${data.stats.failed > 0 ? "alert" : ""}`}>
              <div className="label">فشلت</div>
              <div className="value">{data.stats.failed}</div>
            </div>
          </div>

          {data.status === "qr" && data.qrDataUrl && (
            <div className="modalBox" style={{ maxWidth: 320, padding: 20, textAlign: "center" }}>
              <h2>امسح الرمز من تطبيق واتساب</h2>
              <p className="adminHint">
                واتساب ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={data.qrDataUrl}
                alt="رمز QR لربط واتساب"
                style={{ width: "100%", borderRadius: 8, background: "#fff", padding: 8 }}
              />
              <p className="adminHint">يتجدد الرمز تلقائياً — الصفحة تحدّث كل 3 ثوانٍ</p>
            </div>
          )}

          {data.status === "connecting" && (
            <div className="adminEmpty">جارٍ فتح جلسة واتساب...</div>
          )}

          {data.status === "connected" && (
            <div className="formActions" style={{ justifyContent: "flex-start" }}>
              <button className="btn danger" onClick={handleLogout} disabled={loggingOut}>
                {loggingOut ? "جارٍ الفصل..." : "فصل الرقم وربط رقم آخر"}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
