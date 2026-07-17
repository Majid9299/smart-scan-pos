"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BarcodeScanner } from "@/lib/barcode";
import { recognizeFrame, type RecognitionGuess } from "@/lib/recognizer";
import { findProductByBarcode, type Product } from "@/lib/db";
import type { CartItem } from "@/lib/cart";

type Mode = "barcode" | "vision";

interface Hit {
  mode: Mode;
  label: string;
  confidence: number | null;
  product: Product | null;
}

export default function Scanner({
  onAddToCart,
}: {
  onAddToCart: (item: CartItem) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<BarcodeScanner | null>(null);
  const [engine, setEngine] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<Mode>("barcode");
  const [hit, setHit] = useState<Hit | null>(null);
  const [manualPrice, setManualPrice] = useState("");
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function start() {
      const scanner = new BarcodeScanner();
      await scanner.init();
      if (cancelled) return;
      scannerRef.current = scanner;
      setEngine(scanner.engine);

      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (cancelled) return;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setRunning(true);
      }
    }

    start().catch((err) => {
      setLog((l) => [`تعذّر تشغيل الكاميرا: ${err.message}`, ...l]);
    });

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const scanOnce = useCallback(async () => {
    const video = videoRef.current;
    const scanner = scannerRef.current;
    if (!video || !scanner) return;

    if (mode === "barcode") {
      const result = await scanner.detect(video);
      if (result) {
        const product = (await findProductByBarcode(result.rawValue)) ?? null;
        setHit({
          mode: "barcode",
          label: product ? product.name : result.rawValue,
          confidence: null,
          product,
        });
      }
    } else {
      const guesses: RecognitionGuess[] = await recognizeFrame(video);
      if (guesses.length > 0) {
        setHit({
          mode: "vision",
          label: guesses[0].label,
          confidence: guesses[0].confidence,
          product: null,
        });
      }
    }
  }, [mode]);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(scanOnce, 900);
    return () => clearInterval(interval);
  }, [running, scanOnce]);

  function addToCart() {
    if (!hit) return;
    const price = hit.product?.price ?? Number(manualPrice || 0);
    const key = hit.product?.barcode ?? `vision:${hit.label}`;
    onAddToCart({
      key,
      barcode: hit.product?.barcode ?? null,
      name: hit.label,
      price,
      quantity: 1,
      source: hit.mode === "barcode" ? "barcode" : "vision",
      confidence: hit.confidence,
    });
    setLog((l) => [`أُضيف للسلة: ${hit.label}`, ...l]);
    setHit(null);
    setManualPrice("");
  }

  return (
    <div className="scanner">
      <video ref={videoRef} muted playsInline className="feed" />

      <div className="controls">
        <span className="badge">محرك الباركود: {engine || "..."}</span>
        <div className="modeToggle">
          <button
            className={mode === "barcode" ? "active" : ""}
            onClick={() => {
              setMode("barcode");
              setHit(null);
            }}
          >
            قراءة باركود
          </button>
          <button
            className={mode === "vision" ? "active" : ""}
            onClick={() => {
              setMode("vision");
              setHit(null);
            }}
          >
            تعرف بالذكاء الاصطناعي
          </button>
        </div>
      </div>

      {hit && (
        <div className="hit">
          <p>
            <strong>النتيجة:</strong> {hit.label}
            {hit.confidence !== null && ` (ثقة ${(hit.confidence * 100).toFixed(0)}%)`}
          </p>
          {!hit.product && (
            <input
              type="number"
              placeholder="السعر (ر.ع)"
              value={manualPrice}
              onChange={(e) => setManualPrice(e.target.value)}
            />
          )}
          <button onClick={addToCart}>أضف للسلة</button>
          <button onClick={() => setHit(null)}>إلغاء</button>
        </div>
      )}

      <ul className="log">
        {log.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
