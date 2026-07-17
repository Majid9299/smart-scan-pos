"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { flushSyncQueue, watchConnectivity } from "@/lib/sync";
import { getUnsyncedSales, recordSale, seedProducts } from "@/lib/db";
import { cartTotal, type CartItem } from "@/lib/cart";
import Cart from "@/components/Cart";

// Camera + tfjs only make sense in the browser.
const Scanner = dynamic(() => import("@/components/Scanner"), { ssr: false });

function getDeviceId() {
  const key = "smart-scan-device-id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

// Demo seed so a barcode scan has something to match against out of the box.
const DEMO_PRODUCTS = [
  { barcode: "6291041500213", name: "عصير برتقال 1 لتر", price: 0.9 },
  { barcode: "6281024111035", name: "خبز توست", price: 0.5 },
  { barcode: "0000000000017", name: "ماء 500مل", price: 0.15 },
];

interface Receipt {
  items: CartItem[];
  total: number;
  time: string;
}

export default function Home() {
  const [pending, setPending] = useState(0);
  const [status, setStatus] = useState<"online" | "offline">("offline");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      // Relative (not "/sw.js") so it resolves under whatever base path the
      // page is served from — root locally, "/smart-scan-pos/" on GH Pages.
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
    seedProducts(DEMO_PRODUCTS);
    setStatus(navigator.onLine ? "online" : "offline");

    const deviceId = getDeviceId();

    async function trySync() {
      const result = await flushSyncQueue(deviceId);
      setPending((await getUnsyncedSales()).length);
      if (result.status !== "offline") setStatus("online");
    }

    trySync();
    const unwatch = watchConnectivity(() => {
      setStatus("online");
      trySync();
    });
    const interval = setInterval(trySync, 15000);

    return () => {
      unwatch();
      clearInterval(interval);
    };
  }, []);

  function addToCart(item: CartItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.key === item.key);
      if (existing) {
        return prev.map((c) =>
          c.key === item.key ? { ...c, quantity: c.quantity + item.quantity } : c
        );
      }
      return [...prev, item];
    });
  }

  function changeQuantity(key: string, quantity: number) {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.key !== key));
      return;
    }
    setCart((prev) => prev.map((c) => (c.key === key ? { ...c, quantity } : c)));
  }

  function removeItem(key: string) {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }

  async function checkout() {
    if (cart.length === 0) return;
    const createdAt = new Date().toISOString();
    for (const item of cart) {
      await recordSale({
        barcode: item.barcode,
        productName: item.name,
        price: item.price,
        quantity: item.quantity,
        source: item.source,
        confidence: item.confidence,
        createdAt,
      });
    }
    setReceipt({ items: cart, total: cartTotal(cart), time: createdAt });
    setCart([]);
    setPending((await getUnsyncedSales()).length);
    flushSyncQueue(getDeviceId());
  }

  return (
    <main className="page">
      <header>
        <div className="headerRow">
          <h1>Smart Scan POS</h1>
          <div style={{ display: "flex", gap: 12 }}>
            <Link href="/history" className="navLink">
              سجل المبيعات
            </Link>
            <Link href="/unit" className="navLink">
              صفحة الوحدة
            </Link>
            <Link href="/admin" className="navLink">
              الأدمن
            </Link>
          </div>
        </div>
        <span className={`status ${status}`}>
          {status === "online" ? "متصل" : "دون اتصال — يعمل محلياً"}
          {pending > 0 && ` · ${pending} عملية بانتظار المزامنة`}
        </span>
      </header>

      <Scanner onAddToCart={addToCart} />

      <Cart
        cart={cart}
        onChangeQuantity={changeQuantity}
        onRemove={removeItem}
        onCheckout={checkout}
      />

      {receipt && (
        <div className="receipt">
          <div className="receiptHeader">
            <h2>الفاتورة</h2>
            <button onClick={() => setReceipt(null)}>إغلاق</button>
          </div>
          <p className="receiptTime">{new Date(receipt.time).toLocaleString("ar")}</p>
          <ul>
            {receipt.items.map((item) => (
              <li key={item.key}>
                {item.name} × {item.quantity} — {(item.price * item.quantity).toFixed(2)} ر.ع
              </li>
            ))}
          </ul>
          <div className="receiptTotal">الإجمالي: {receipt.total.toFixed(2)} ر.ع</div>
        </div>
      )}
    </main>
  );
}
